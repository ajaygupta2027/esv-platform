import type { Prisma, Wallet, WalletTransaction } from "@prisma/client";
import { db } from "@/lib/infra/db";
import { isTestFranchise } from "@/lib/infra/test-node";

export class WalletConflictError extends Error {
  constructor() {
    super("Wallet is being updated concurrently. Please retry.");
  }
}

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
    take: 30,
  });
  return { wallet, transactions };
}

export async function applyCredit(
  tx: Prisma.TransactionClient,
  wallet: Wallet,
  amountPaise: number,
  refType: string,
  refId: string,
  meta?: Prisma.InputJsonValue
): Promise<WalletTransaction> {

  const isTest = await isTestFranchise(wallet.franchiseId);
  const testMeta = isTest ? { test: true } : {};


  const newBalance = wallet.balancePaise + amountPaise;
  const updated = await tx.wallet.updateMany({
    where: { id: wallet.id, version: wallet.version },
    data: { balancePaise: newBalance, version: wallet.version + 1 },
  });

  if (updated.count === 0) throw new WalletConflictError();
  return tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: "CREDIT",
      amountPaise,
      balanceAfterPaise: newBalance,
      refType,
      refId,
      meta: { ...testMeta, ...(meta as object ?? {}) },
    },
  });
}

export type SettleResult = "credited" | "already" | "mismatch" | "not-found";

/**
 * Idempotent settlement: CREATED -> CAPTURED gate runs once before ledger credit.
 * Webhook replays and poll retries cannot double-credit.
 */
export async function settlePaymentCredit(params: {
  ourPaymentId: string;
  rzpPaymentId: string;
  amountPaise: number;
  method?: string | null;
  source: "WEBHOOK" | "POLL";
}): Promise<SettleResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        const payment = await tx.payment.findUnique({
          where: { id: params.ourPaymentId },
        });
        if (!payment) return "not-found";
        if (payment.status === "CAPTURED") return "already";
        if (payment.amountPaise !== params.amountPaise) return "mismatch";

        const gated = await tx.payment.updateMany({
          where: { id: payment.id, status: "CREATED" },
          data: { status: "CAPTURED", paymentId: params.rzpPaymentId },
        });
        if (gated.count === 0) return "already";

        const wallet = await tx.wallet.findUnique({
          where: { id: payment.walletId },
        });
        if (!wallet) {
          throw new Error(`Wallet missing for payment ${payment.id}`);
        }

        await applyCredit(
          tx,
          wallet,
          payment.amountPaise,
          "PAYMENT",
          params.rzpPaymentId,
          {
            method: params.method ?? null,
            source: params.source,
            orderId: payment.orderId,
          }
        );

        return "credited";
      });
    } catch (e) {
      if (e instanceof WalletConflictError) continue;
      throw e;
    }
  }
  throw new WalletConflictError();
}


/** Compensation path: refund failed issuance via a REVERSAL ledger entry. */
export async function applyReversal(
  tx: Prisma.TransactionClient,
  walletId: string,
  amountPaise: number,
  refId: string,
  meta?: Prisma.InputJsonValue
) {
  const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
  if (!wallet) throw new Error("Wallet missing for reversal.");
  const newBalance = wallet.balancePaise + amountPaise;
  const updated = await tx.wallet.updateMany({
    where: { id: walletId, version: wallet.version },
    data: { balancePaise: newBalance, version: wallet.version + 1 },
  });
  if (updated.count === 0) throw new WalletConflictError();
  return tx.walletTransaction.create({
    data: {
      walletId,
      type: "REVERSAL",
      amountPaise,
      balanceAfterPaise: newBalance,
      refType: "CERTIFICATE",
      refId,
      meta,
    },
  });
}

/** Issuance debit: enforce frozen and balance checks on the server. */
export async function applyDebit(
  tx: Prisma.TransactionClient,
  wallet: Wallet,
  amountPaise: number,
  refType: string,
  refId: string,
  meta?: Prisma.InputJsonValue
) {
  const isTest = await isTestFranchise(wallet.franchiseId);
  const testMeta = isTest ? { test: true } : {};


  if (wallet.isFrozen) {
    throw new Error(
      "Wallet is frozen. Issue certificates after the centre is reactivated."
    );
  }
  if (wallet.balancePaise < amountPaise) {
    throw new Error(
      `Insufficient wallet balance. ₹${(amountPaise / 100).toLocaleString("en-IN")} is required.`
    );
  }
  const newBalance = wallet.balancePaise - amountPaise;
  const updated = await tx.wallet.updateMany({
    where: { id: wallet.id, version: wallet.version },
    data: { balancePaise: newBalance, version: wallet.version + 1 },
  });
  if (updated.count === 0) throw new WalletConflictError();
  return tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: "DEBIT",
      amountPaise,
      balanceAfterPaise: newBalance,
      refType,
      refId,
      meta: { ...testMeta, ...(meta as object ?? {}) },
    },
  });
}