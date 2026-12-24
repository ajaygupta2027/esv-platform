import type { Prisma } from "@prisma/client";
import { db } from "@/lib/infra/db";

export async function createWallet(
  franchiseId: string,
  tx: Prisma.TransactionClient = db
) {
  return tx.wallet.create({
    data: { franchiseId, balancePaise: 0, version: 0 },
  });
}

export async function setFrozen(
  franchiseId: string,
  frozen: boolean,
  tx: Prisma.TransactionClient = db
) {
  return tx.wallet.updateMany({
    where: { franchiseId },
    data: { isFrozen: frozen },
  });
}

export async function getWalletSummary(franchiseId: string) {
  const wallet = await db.wallet.findUnique({ where: { franchiseId } });
  if (!wallet) return null;

  const transactions = await db.walletTransaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return { wallet, transactions };
}
