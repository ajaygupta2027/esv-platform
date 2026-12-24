import Redis from "ioredis";
import { env } from "@/lib/env";

let redis: Redis | undefined;

export function getRedis(): Redis {
  redis ??= new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1 });
  return redis;
}
