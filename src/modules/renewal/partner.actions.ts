"use server";

import { db } from "@/lib/infra/db";
import { requireRoles } from "@/modules/auth/guard";
import { isStorageConfigured, putPrivateObject } from "@/lib/infra/storage";

export type RenewalState = { ok?: boolean; error?: string } | null;

export async function submitRenewalAction(
  _prev: RenewalState,
  formData: FormData
): Promise<RenewalState> {
  try {
    const { userId } = await requireRoles("FRANCHISE");

    const franchiseId = String(formData.get("franchiseId"));
    const amountPaise = Number(formData.get("amountPaise"));
    const method = String(formData.get("method"));
    const utr = String(formData.get("utr") ?? "").trim();
    const paidOn = String(formData.get("paidOn"));
    const validFrom = new Date(String(formData.get("validFrom")));
    const validDays = Number(formData.get("validDays"));
    const screenshot = formData.get("screenshot");

    if (!["UPI", "NEFT", "IMPS", "CASH"].includes(method)) {
      return { error: "Method galat hai." };
    }
    if (utr.length < 4) return { error: "UTR/ref number zaroori hai." };
    if (!paidOn) return { error: "Paid on date chahiye." };

    const me = await db.user.findUnique({
      where: { id: userId },
      select: { franchiseId: true },
    });
    if (!me?.franchiseId || me.franchiseId !== franchiseId) {
      return { error: "Franchise mismatch." };
    }

    // Check pending invoice
    const existing = await db.renewalInvoice.findFirst({
      where: { franchiseId, status: "PENDING" },
    });
    if (existing) {
      return {
        error: "Aapka ek pending renewal already hai. Admin usko approve kare pehle.",
      };
    }

    let screenshotKey: string | null = null;
    if (screenshot instanceof File && screenshot.size > 0) {
      if (!isStorageConfigured()) return { error: "Storage configure nahi hai." };
      if (screenshot.size > 5 * 1024 * 1024) {
        return { error: "Screenshot 5MB se chhota hona chahiye." };
      }
      const ext = screenshot.type === "image/png" ? "png" : "jpg";
      screenshotKey = `renewals/${franchiseId}/${Date.now()}.${ext}`;
      await putPrivateObject(
        screenshotKey,
        Buffer.from(await screenshot.arrayBuffer()),
        screenshot.type
      );
    }

    const validUntil = new Date(
      validFrom.getTime() + validDays * 24 * 60 * 60 * 1000
    );

    await db.renewalInvoice.create({
      data: {
        franchiseId,
        amountPaise,
        status: "PENDING",
        paymentMethod: method,
        paymentId: utr,
        validFrom,
        validUntil,
        ...(screenshotKey ? { approvedBy: null } : {}),
      },
    });

    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Renewal submit nahi hua.";
    return { error: msg };
  }
}
