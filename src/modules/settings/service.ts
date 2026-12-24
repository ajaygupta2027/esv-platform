import { db } from "@/lib/infra/db";

export const PRICE_KEY = "CERTIFICATE_PRICE";

export async function getActivePrice(now = new Date()) {
  return db.priceConfig.findFirst({
    where: { key: PRICE_KEY, effectiveFrom: { lte: now } },
    orderBy: { effectiveFrom: "desc" },
  });
}

export async function getPendingPrice(now = new Date()) {
  return db.priceConfig.findFirst({
    where: { key: PRICE_KEY, effectiveFrom: { gt: now } },
    orderBy: { effectiveFrom: "asc" },
  });
}

export async function getPriceConfig(now = new Date()) {
  return getActivePrice(now);
}

export async function getPriceHistory() {
  return db.priceHistory.findMany({
    where: { key: PRICE_KEY },
    orderBy: { changedAt: "desc" },
    take: 30,
  });
}
