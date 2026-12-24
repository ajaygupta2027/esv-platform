import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import type { CreatedOrder, FetchedPayment, PaymentProvider } from "./provider";

const BASE = "https://api.razorpay.com/v1";

function authHeader(): string {
    const token = Buffer.from(
        `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");
    return `Basic ${token}`;
}

export const razorpayProvider: PaymentProvider = {
    async createOrder(amountPaise, receipt) {
        const res = await fetch(`${BASE}/orders`, {
            method: "POST",
            headers: {
                Authorization: authHeader(),
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                amount: amountPaise,
                currency: "INR",
                receipt,
                notes: { purpose: "esv-wallet-recharge" },
            }),
        });
        if (!res.ok) {
            throw new Error(`Razorpay order creation failed (${res.status}).`);
        }
        const json = (await res.json()) as { id: string };
        return { orderId: json.id };
    },

    async fetchOrderPayments(orderId) {
        const res = await fetch(`${BASE}/orders/${orderId}/payments`, {
            headers: { Authorization: authHeader() },
        });
        if (!res.ok) {
            throw new Error(`Razorpay order payments fetch failed (${res.status}).`);
        }
        const json = (await res.json()) as {
            items: { id: string; status: string; amount: number; method?: string }[];
        };
        return json.items.map((p) => ({
            rzpPaymentId: p.id,
            status: p.status,
            amountPaise: p.amount,
            method: p.method ?? null,
        }));
    },

    verifyWebhookSignature(rawBody, signature) {
        if (!env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;
        const hmac = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
            .update(rawBody)
            .digest("hex");
        const a = Buffer.from(hmac);
        const b = Buffer.from(signature);
        if (a.length !== b.length) return false;
        return timingSafeEqual(a, b);
    },
};

/** Swap Cashfree or PhonePe here without changing callers (ADR-001). */
export const provider: PaymentProvider = razorpayProvider;
