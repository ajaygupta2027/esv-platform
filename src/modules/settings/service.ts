import { db } from "@/lib/infra/db";

export const PRICE_KEY = "CERTIFICATE_PRICE";

export async function getPriceConfig() {
  return db.priceConfig.findUnique({ where: { key: PRICE_KEY } });
}

export async function getPriceHistory() {
  return db.priceHistory.findMany({
    where: { key: PRICE_KEY },
    orderBy: { changedAt: "desc" },
    take: 30,
  });
}
