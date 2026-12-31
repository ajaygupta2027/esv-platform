export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("../sentry.server.config");
  if (process.env.NEXT_RUNTIME === "edge") await import("../sentry.edge.config");
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const g = globalThis as unknown as { __esvWorkersStarted?: boolean };
  if (g.__esvWorkersStarted) return;
  g.__esvWorkersStarted = true;

  const [{ startOutboxWorker }, { scheduleCrons, startCronWorker }] = await Promise.all([
    import("@/workers/outbox-processor"),
    import("@/workers/reconcile"),
  ]);

  startOutboxWorker();
  startCronWorker();
  await scheduleCrons();
  console.log("[instrumentation] outbox worker + cron worker started");
}
