"use server";

import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";
import { requireRoles } from "@/modules/auth/guard";
import { createRecharge, getPaymentStatus } from "@/modules/payment/service";

async function myWalletId(): Promise<string | null> {
    const { userId } = await requireRoles("FRANCHISE");
    const user = await db.user.findUnique({
        where: { id: userId },
        select: {
            franchise: { select: { wallet: { select: { id: true } } } },
        },
    });
    return user?.franchise?.wallet?.id ?? null;
}

export type RechargeOrderResult =
    | { ok: true; orderId: string; amountPaise: number; keyId: string }
    | { ok: false; error: string };

export async function createRechargeOrderAction(
    formData: FormData
): Promise<RechargeOrderResult> {
    try {
        const walletId = await myWalletId();
        if (!walletId) {
            return {
                ok: false,
                error: "Wallet not found for your centre. Please contact support.",
            };
        }
        const rupees = Number(formData.get("rupees"));
        if (!Number.isFinite(rupees)) {
            return { ok: false, error: "Enter a valid recharge amount." };
        }
        const { orderId, amountPaise } = await createRecharge(
            walletId,
            Math.round(rupees * 100)
        );
        return {
            ok: true,
            orderId,
            amountPaise,
            keyId: env.RAZORPAY_KEY_ID ?? "",
        };
    } catch (e) {
        return {
            ok: false,
            error: e instanceof Error ? e.message : "Unable to create order.",
        };
    }
}

export async function getPaymentStatusAction(orderId: string): Promise<string> {
    await requireRoles("FRANCHISE");
    return getPaymentStatus(orderId);
}
