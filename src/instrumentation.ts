export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const g = globalThis as unknown as { _esvWorkerStarted?: boolean };
  if (g._esvWorkerStarted) return;
  g._esvWorkerStarted = true;

  const { startOutboxWorker } = await import("@/workers/outbox-processor");
  startOutboxWorker();
  console.log("[instrumentation] outbox worker started");
}
