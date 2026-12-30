import { Queue, Worker } from "bullmq";
import { env } from "@/lib/env";
import { db } from "@/lib/infra/db";
import { applyReversal } from "@/modules/wallet/service";

export const CRON_QUEUE = "esv-cron";

/** pdfKey null + 1 hour purana certificate = failed issuance → REVERSAL + cleanup. */
export async function reconcileOrphanCertificates(): Promise<number> {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const orphans = await db.certificate.findMany({
    where: { pdfKey: null, createdAt: { lt: cutoff } },
    select: { id: true, serial: true, enrollmentId: true },
    take: 50,
  });

  for (const c of orphans) {
    await db.$transaction(async (tx) => {
      const debit = await tx.walletTransaction.findFirst({
        where: { type: "DEBIT", refType: "CERTIFICATE", refId: c.enrollmentId ?? c.id },
        orderBy: { createdAt: "desc" },
      });
      if (debit) {
        await applyReversal(tx, debit.walletId, debit.amountPaise, debit.refId, {
          reason: "reconcile-orphan",
          serial: c.serial,
        });
      }
      await tx.certificate.delete({ where: { id: c.id } });
      if (c.enrollmentId) {
        await tx.enrollment.update({
          where: { id: c.enrollmentId },
          data: { status: "ENROLLED", enrollmentNo: null },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: "system",
          action: "certificate.reconciled",
          entity: "Certificate",
          entityId: c.id,
          meta: { serial: c.serial },
        },
      });
    });
  }
  return orphans.length;
}

/** 24h se CREATED payment = gateway par atka/abandoned → FAILED mark (ledger untouched). */
export async function reconcileStuckPayments(): Promise<number> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const res = await db.payment.updateMany({
    where: { status: "CREATED", createdAt: { lt: cutoff } },
    data: { status: "FAILED" },
  });
  return res.count;
}

export async function scheduleCrons(): Promise<void> {
  const q = new Queue(CRON_QUEUE, { connection: { url: env.REDIS_URL } });
  await q.upsertJobScheduler("reconcile-15min", { every: 15 * 60 * 1000 }, { name: "reconcile" });
  await q.close();
}

export function startCronWorker(): Worker {
  return new Worker(
    CRON_QUEUE,
    async (job) => {
      if (job.name !== "reconcile") return;
      const certs = await reconcileOrphanCertificates();
      const payments = await reconcileStuckPayments();
      if (certs || payments) console.log("[cron] reconciled:", { certs, payments });
    },
    { connection: { url: env.REDIS_URL }, concurrency: 1 },
  );
}