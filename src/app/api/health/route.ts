import { NextResponse } from "next/server";
import { db } from "@/lib/infra/db";
import { getRedis } from "@/lib/infra/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, string> = {};
  let ok = true;

  try {
    await db.$queryRaw`SELECT 1`;
    checks.db = "ok";
  } catch {
    checks.db = "fail";
    ok = false;
  }
  try {
    await getRedis().ping();
    checks.redis = "ok";
  } catch {
    checks.redis = "fail";
    ok = false;
  }

  return NextResponse.json({ ok, checks, ts: new Date().toISOString() }, { status: ok ? 200 : 503 });
}