import { headers } from "next/headers";
import Redis from "ioredis";
import { env } from "@/lib/env";

let redis: Redis | undefined;

function getRedis(): Redis {
  redis ??= new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1 });
  return redis;
}

/** true = allowed. Redis down ho to fail-open (warn ke saath) — form kabhi hard-block nahi. */
export async function rateLimit(
  key: string,
  limit: number,
  windowSec: number
): Promise<boolean> {
  try {
    const r = getRedis();
    const n = await r.incr(key);
    if (n === 1) await r.expire(key, windowSec);
    return n <= limit;
  } catch {
    console.warn("[ratelimit] redis unavailable, fail-open:", key);
    return true;
  }
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0] ??
    h.get("x-real-ip") ??
    "unknown"
  ).trim();
}
