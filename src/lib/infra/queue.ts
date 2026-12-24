import { Queue } from "bullmq";
import { env } from "@/lib/env";

export const OUTBOX_QUEUE = "esv-outbox";

let queue: Queue | undefined;

export function getQueue(): Queue {
  queue ??= new Queue(OUTBOX_QUEUE, { connection: { url: env.REDIS_URL } });
  return queue;
}

/** Deduplicated by jobId so the same outbox row is not queued twice. */
export async function enqueueOutbox(outboxEventId: string): Promise<void> {
  try {
    await getQueue().add(
      "process",
      { outboxEventId },
      {
        jobId: `outbox-${outboxEventId}`,
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
      }
    );
  } catch {
    // Event remains durable in PostgreSQL; the worker sweep recovers it (ADR-017).
    console.warn("[queue] enqueue failed, sweep will retry:", outboxEventId);
  }
}
