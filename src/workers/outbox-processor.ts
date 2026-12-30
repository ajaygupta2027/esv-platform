import { Worker, type Job } from "bullmq";
import { env } from "@/lib/env";
import { db } from "@/lib/infra/db";
import { OUTBOX_QUEUE, enqueueOutbox } from "@/lib/infra/queue";
import { dispatchEvent } from "@/modules/notification/dispatcher";
import { HANDLERS } from "./handlers";

const NOTIFY_EVENTS = new Set([
  "franchise.application_submitted",
  "franchise.approved",
  "franchise.rejected",
  "franchise.changes_requested",
  "franchise.suspended",
  "franchise.reactivated",
  "wallet.recharged",
  "certificate.issued",
  "price.updated",
  "contact.message",
]);

export async function processOutboxJob(
  job: Job<{ outboxEventId: string }>
): Promise<void> {
  const id = job.data.outboxEventId;
  const event = await db.outboxEvent.findUnique({ where: { id } });
  if (!event) return;
  if (event.processedAt) return;

  const handler = HANDLERS[event.type];
  if (!handler) {
    await db.outboxEvent.update({
      where: { id },
      data: { processedAt: new Date(), lastError: "no-handler" },
    });
    console.warn("[worker] unknown event type:", event.type);
    return;
  }

  try {
    await handler(event.payload as Record<string, unknown>);

    if (NOTIFY_EVENTS.has(event.type)) {
      await dispatchEvent(event.type, event.payload as Record<string, unknown>);
      if (event.type === "price.updated") {
        await db.priceHistory.updateMany({
          where: { noticeSent: false },
          data: { noticeSent: true },
        });
      }
    }

    await db.outboxEvent.update({
      where: { id },
      data: { processedAt: new Date(), attempts: { increment: 1 } },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    await db.outboxEvent
      .update({
        where: { id },
        data: { attempts: { increment: 1 }, lastError: msg },
      })
      .catch(() => {});
    throw e;
  }
}

export function startOutboxWorker(): Worker {
  const worker = new Worker(OUTBOX_QUEUE, processOutboxJob, {
    connection: { url: env.REDIS_URL },
    concurrency: env.WORKER_CONCURRENCY ?? 3,
  });

  worker.on("failed", (job, err) =>
    console.error("[worker] job failed:", job?.id, err.message)
  );

  const sweep = setInterval(async () => {
    try {
      const stale = await db.outboxEvent.findMany({
        where: {
          processedAt: null,
          attempts: { lt: 5 },
          createdAt: { lt: new Date(Date.now() - 60_000) },
        },
        select: { id: true },
        take: 20,
      });
      for (const s of stale) await enqueueOutbox(s.id);
    } catch (e) {
      console.warn("[worker] sweep error:", e);
    }
  }, 30_000);

  worker.on("closed", () => clearInterval(sweep));
  return worker;
}