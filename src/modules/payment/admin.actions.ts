"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PaymentStatus } from "@prisma/client";
import { db } from "@/lib/infra/db";
import { nextSerial, formatSerial } from "@/lib/serial";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { emit } from "@/modules/notification/service";
import { applyCredit } from "@/modules/wallet/service";

const METHODS = ["UPI", "CASH", "NEFT", "IMPS"] as const;

function isRedirectOrAuthError(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const err = e as { digest?: unknown; name?: unknown };
  if (typeof err.digest === "string" && err.digest.startsWith("NEXT_")) return true;
  return err.name === "UnauthorizedError" || err.name === "ForbiddenError";
}

export async function manualCreditAction(formData: FormData) {
  const franchiseId = String(formData.get("franchiseId") ?? "");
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
    if (!fr.wallet) {
      throw new Error(
        "Franchise ka wallet initialized nahi hai — pehle centre approve karein.",
      );
    }

    const walletId = fr.wallet.id;
    const baseBalancePaise = fr.wallet.balancePaise;
    const amountPaise = Math.round(rupees * 100);
    const year = new Date().getFullYear();
    const orderId = formatSerial("MAN", year, await nextSerial(`MAN-${year}`));

    await db.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          walletId,
          provider: "MANUAL",
          orderId,
          paymentId: utr || null,
          amountPaise,
          status: PaymentStatus.CAPTURED,
          webhookRaw: {
            method,
            utr: utr || null,
            paidOn: paidOn || null,
            note: note || null,
            recordedBy: userId,
          },
        },
      });

      const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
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
      walletId,
      franchiseId: fr.id,
      amountPaise,
      rzpPaymentId: orderId,
      ownerEmail: fr.ownerEmail,
      ownerPhone: fr.ownerPhone,
      instituteName: fr.instituteName,
      balancePaise: baseBalancePaise + amountPaise,
      method,
    });

    revalidatePath("/admin/franchises");
    redirect(`/admin/franchises/${franchiseId}?ok=manual-credit`);
  } catch (e) {
    if (isRedirectOrAuthError(e)) throw e;
    const msg = e instanceof Error ? e.message : "Manual credit fail hua.";
    redirect(`/admin/franchises/${franchiseId}?error=${encodeURIComponent(msg)}`);
  }
}

export async function approveIntimationAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const redirectFranchiseId = String(formData.get("franchiseId") ?? "");
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");

    const intimation = await db.paymentIntimation.findUnique({
      where: { id },
      include: {
        franchise: {
          select: {
            id: true,
            code: true,
            ownerEmail: true,
            ownerPhone: true,
            instituteName: true,
            wallet: { select: { id: true, balancePaise: true } },
          },
        },
      },
    });
    if (!intimation) throw new Error("Intimation nahi mili.");
    if (intimation.status !== "PENDING") {
      throw new Error("Ye intimation already process ho chuki hai.");
    }
    if (!intimation.franchise.wallet) {
      throw new Error("Franchise wallet nahi mila.");
    }

    const walletId = intimation.franchise.wallet.id;
    const baseBalancePaise = intimation.franchise.wallet.balancePaise;
    const targetFranchiseId = redirectFranchiseId || intimation.franchiseId;
    const year = new Date().getFullYear();
    const orderId = formatSerial("INT", year, await nextSerial(`INT-${year}`));

    await db.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          walletId,
          provider: "MANUAL",
          orderId,
          paymentId: intimation.utr || null,
          amountPaise: intimation.amountPaise,
          status: PaymentStatus.CAPTURED,
          webhookRaw: {
            method: intimation.method,
            utr: intimation.utr,
            paidOn: intimation.paidOn ? intimation.paidOn.toISOString() : null,
            intimationId: intimation.id,
            approvedBy: userId,
            screenshot: intimation.screenshotKey,
          },
        },
      });

      const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
      if (!wallet) throw new Error("Wallet missing");

      await applyCredit(tx, wallet, intimation.amountPaise, "MANUAL", orderId, {
        method: intimation.method,
        utr: intimation.utr,
        intimationId: intimation.id,
      });

      await tx.paymentIntimation.update({
        where: { id: intimation.id },
        data: {
          status: "APPROVED",
          approvedBy: userId,
          approvedAt: new Date(),
          paymentId: payment.id,
        },
      });
    });

    await logAudit(userId, "intimation.approved", "PaymentIntimation", id, {
      amountPaise: intimation.amountPaise,
      franchiseId: intimation.franchiseId,
    });

    await emit("wallet.recharged", {
      walletId,
      franchiseId: intimation.franchise.id,
      amountPaise: intimation.amountPaise,
      rzpPaymentId: orderId,
      ownerEmail: intimation.franchise.ownerEmail,
      ownerPhone: intimation.franchise.ownerPhone,
      instituteName: intimation.franchise.instituteName,
      balancePaise: baseBalancePaise + intimation.amountPaise,
      method: `intimation (${intimation.method})`,
    });

    revalidatePath("/admin/franchises");
    redirect(`/admin/franchises/${targetFranchiseId}/intimations?ok=approved`);
  } catch (e) {
    if (isRedirectOrAuthError(e)) throw e;
    const msg = e instanceof Error ? e.message : "Approval fail hua.";
    const targetFranchiseId = redirectFranchiseId || "unknown";
    redirect(
      `/admin/franchises/${targetFranchiseId}/intimations?error=${encodeURIComponent(msg)}`,
    );
  }
}

export async function rejectIntimationAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const redirectFranchiseId = String(formData.get("franchiseId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (reason.length < 5) {
      throw new Error("Reason kam se kam 5 characters ka likhein.");
    }

    const intimation = await db.paymentIntimation.findUnique({ where: { id } });
    if (!intimation || intimation.status !== "PENDING") {
      throw new Error("Intimation nahi mili ya already process ho chuki.");
    }

    await db.paymentIntimation.update({
      where: { id },
      data: {
        status: "REJECTED",
        adminNote: reason,
        approvedBy: userId,
        approvedAt: new Date(),
      },
    });
    await logAudit(userId, "intimation.rejected", "PaymentIntimation", id, { reason });

    revalidatePath("/admin/franchises");
    redirect(
      `/admin/franchises/${redirectFranchiseId || intimation.franchiseId}/intimations?ok=rejected`,
    );
  } catch (e) {
    if (isRedirectOrAuthError(e)) throw e;
    const msg = e instanceof Error ? e.message : "Rejection fail hua.";
    const targetFranchiseId = redirectFranchiseId || "unknown";
    redirect(
      `/admin/franchises/${targetFranchiseId}/intimations?error=${encodeURIComponent(msg)}`,
    );
  }
}
