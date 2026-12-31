import { db } from "@/lib/infra/db";
import { provider } from "./razorpay";
import { settlePaymentCredit } from "@/modules/wallet/service";
import { emit } from "@/modules/notification/service";
import { sendMail } from "@/lib/infra/mail";
import { logTestAction, shouldSkipRealPayment } from "@/lib/infra/test-node";

export const RECHARGE_MIN_PAISE = 500 * 100; // ₹500
export const RECHARGE_MAX_PAISE = 200000 * 100; // ₹2,00,000
import Razorpay from "razorpay";
import { env } from "@/lib/env";

export async function createRecharge(walletId: string, amountPaise: number) {
  if (
    !Number.isInteger(amountPaise) ||
    amountPaise < RECHARGE_MIN_PAISE ||
    amountPaise > RECHARGE_MAX_PAISE
  ) {
    throw new Error("Recharge amount must be between ₹500 and ₹2,00,000.");
  }

  const wallet = await db.wallet.findUnique({ where: { id: walletId } });
  if (!wallet) throw new Error("Wallet not found.");
  if (wallet.isFrozen) {
    throw new Error(
      "Wallet is frozen. Recharge after your centre is reactivated."
    );
  }

  const { orderId } = await provider.createOrder(
    amountPaise,
    `esv-${Date.now()}`
  );
  await db.payment.create({
    data: { walletId, orderId, amountPaise, status: "CREATED" },
  });
  return { orderId, amountPaise };
}

export async function settleFromWebhook(
  rawBody: string,
  signature: string
): Promise<{ ok: boolean; status?: number }> {
  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    console.error("[webhook] signature verification failed");
    return { ok: false, status: 401 };
  }

  let payload: {
    event?: string;
    payload?: { payment?: { entity?: Record<string, unknown> } };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { ok: false, status: 400 };
  }

  if (payload.event !== "payment.captured") return { ok: true };

  const ent = payload.payload?.payment?.entity as
    | { id?: string; order_id?: string; amount?: number; method?: string }
    | undefined;
  if (!ent?.id || !ent?.order_id || typeof ent.amount !== "number") {
    return { ok: false, status: 400 };
  }

  const ours = await db.payment.findUnique({
    where: { orderId: ent.order_id },
    select: { id: true, amountPaise: true, walletId: true },
  });
  if (!ours) {
    console.error("[webhook] unknown order:", ent.order_id);
    return { ok: false, status: 400 };
  }
  if (ours.amountPaise !== ent.amount) {
    console.error(
      "[webhook] amount mismatch",
      ent.order_id,
      ent.amount,
      ours.amountPaise
    );
    return { ok: false, status: 400 };
  }

  const result = await settlePaymentCredit({
    ourPaymentId: ours.id,
    rzpPaymentId: ent.id,
    amountPaise: ent.amount,
    method: ent.method,
    source: "WEBHOOK",
  });
  if (result === "credited") {
    await afterCredit(ours.walletId, ent.id, ent.amount);
  }
  return { ok: true };
}

/** Self-heal when a webhook is delayed or missed by settling from Razorpay. */
export async function settleByFetch(orderId: string): Promise<void> {
  const ours = await db.payment.findUnique({
    where: { orderId },
    select: { id: true, status: true, walletId: true },
  });
  if (!ours || ours.status !== "CREATED") return;

  const items = await provider.fetchOrderPayments(orderId);
  const captured = items.find((p) => p.status === "captured");
  if (!captured) return;

  const result = await settlePaymentCredit({
    ourPaymentId: ours.id,
    rzpPaymentId: captured.rzpPaymentId,
    amountPaise: captured.amountPaise,
    method: captured.method,
    source: "POLL",
  });
  if (result === "credited") {
    await afterCredit(ours.walletId, captured.rzpPaymentId, captured.amountPaise);
  }
}

export async function getPaymentStatus(orderId: string): Promise<string> {
  const row = await db.payment.findUnique({
    where: { orderId },
    select: { status: true, createdAt: true },
  });
  if (!row) return "MISSING";
  if (row.status === "CAPTURED") return "CAPTURED";

  const ageSec = (Date.now() - row.createdAt.getTime()) / 1000;
  if (ageSec > 20) await settleByFetch(orderId);

  const fresh = await db.payment.findUnique({
    where: { orderId },
    select: { status: true },
  });
  return fresh?.status ?? "MISSING";
}

async function afterCredit(
  walletId: string,
  rzpPaymentId: string,
  amountPaise: number
) {
  await emit("wallet.recharged", { walletId, amountPaise, rzpPaymentId });

  // Temporary receipt mail; Phase 5 worker moves templates to outbox (ADR-006).
  const wallet = await db.wallet.findUnique({
    where: { id: walletId },
    select: {
      balancePaise: true,
      franchise: {
        select: {
          code: true,
          ownerEmail: true,
          ownerName: true,
          instituteName: true,
        },
      },
    },
  });
  if (!wallet) return;

  const formattedAmount = (amountPaise / 100).toLocaleString("en-IN");
  const formattedBalance = (wallet.balancePaise / 100).toLocaleString("en-IN");

  await sendMail(
    wallet.franchise.ownerEmail,
    `Wallet recharge receipt - ₹${formattedAmount}`,
    `<p>${wallet.franchise.instituteName} (${wallet.franchise.code})</p>
     <p><b>₹${formattedAmount}</b> has been credited to your wallet.</p>
     <p>Payment reference: ${rzpPaymentId}<br/>Current balance: <b>₹${formattedBalance}</b></p>
     <p style="color:#666;font-size:12px">This is a wallet credit receipt; GST tax invoices are enabled in Phase 6.</p>`
  );
}

const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export async function createRazorpayOrder(amountPaise: number, currency: string, receipt: string) {
  const skipReal = await shouldSkipRealPayment();
  
  if (skipReal) {
    logTestAction("RAZORPAY_ORDER_SKIPPED", { amountPaise, receipt });
    // Return fake order for UI flow
    return {
      id: `order_test_${Date.now()}`,
      amount: amountPaise,
      currency,
      receipt,
      status: "created",
      isTest: true,
    };
  }

  // Real Razorpay call
  return razorpay.orders.create({ amount: amountPaise, currency, receipt });
}