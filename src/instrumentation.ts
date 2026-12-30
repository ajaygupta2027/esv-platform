import { startOutboxWorker } from "@/workers/outbox-processor";
import { scheduleCrons, startCronWorker } from "@/workers/reconcile";

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("../sentry.server.config");
  if (process.env.NEXT_RUNTIME === "edge") await import("../sentry.edge.config");
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const g = globalThis as unknown as { __esvWorkersStarted?: boolean };
  if (g.__esvWorkersStarted) return;
  g.__esvWorkersStarted = true;

  startOutboxWorker();
  startCronWorker();
  await scheduleCrons();
  console.log("[instrumentation] outbox worker + cron worker started");
}