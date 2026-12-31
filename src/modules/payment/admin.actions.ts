"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { nextSerial, formatSerial } from "@/lib/serial";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { emit } from "@/modules/notification/service";
import { applyCredit } from "@/modules/wallet/service";

const METHODS = ["UPI", "CASH", "NEFT", "IMPS"] as const;

export async function manualCreditAction(formData: FormData) {
  const franchiseId = String(formData.get("franchiseId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const rupees = Number(formData.get("rupees"));
    const method = String(formData.get("method")) as (typeof METHODS)[number];
    const utr = String(formData.get("utr") ?? "").trim();
    const paidOn = String(formData.get("paidOn") || "");
    const note = String(formData.get("note") ?? "").trim();

    if (!Number.isFinite(rupees) || rupees < 100 || rupees > 200000) {
      throw new Error("Amount ₹100–₹2,00,000 ke beech rakhein.");
    }
    if (!METHODS.includes(method)) {
      throw new Error("Method sahi chunein.");
    }
    if (method !== "CASH" && utr.length < 4) {
      throw new Error("UPI/NEFT/IMPS ke liye UTR/ref number zaroori hai.");
    }

    const fr = await db.franchise.findUnique({
      where: { id: franchiseId },
      include: {
        wallet: true,
      },
    });
    
    if (!fr) throw new Error("Franchise nahi mila.");
    if (!fr.wallet) throw new Error("Franchise ka wallet initialized nahi hai — pehle centre approve karein.");

    const amountPaise = Math.round(rupees * 100);
    const year = new Date().getFullYear();
    const orderId = formatSerial("MAN", year, await nextSerial(`MAN-${year}`));

    await db.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          walletId: fr.wallet!.id,
          provider: "MANUAL",
          orderId,
          paymentId: utr || null,
          amountPaise,
          status: "CAPTURED",
          webhookRaw: {
            method,
            utr: utr || null,
            paidOn: paidOn || null,
            note: note || null,
            recordedBy: userId,
          },
        },
      });
      
      const wallet = await tx.wallet.findUnique({ where: { id: fr.wallet!.id } });
      if (!wallet) throw new Error("Wallet missing");
      
      await applyCredit(tx, wallet, amountPaise, "MANUAL", orderId, {
        method,
        utr: utr || null,
        note: note || null,
      });
    });

    await logAudit(userId, "payment.manual_credit", "Payment", orderId, {
      franchiseId,
      amountPaise,
      method,
      utr,
    });

    await emit("wallet.recharged", {
      walletId: fr.wallet.id,
      franchiseId: fr.id,
      amountPaise,
      rzpPaymentId: orderId,
      ownerEmail: fr.ownerEmail,
      ownerPhone: fr.ownerPhone,
      instituteName: fr.instituteName,
      balancePaise: fr.wallet.balancePaise + amountPaise,
      method,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Manual credit fail hua.";
    redirect(`/admin/franchises/${franchiseId}?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/franchises");
  redirect(`/admin/franchises/${franchiseId}?ok=manual-credit`);
}