"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { requireRoles } from "@/modules/auth/guard";
import { isStorageConfigured, putPrivateObject } from "@/lib/infra/storage";

const METHODS = ["UPI", "NEFT", "IMPS", "CASH"] as const;
const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;

export type IntimationState = { ok?: boolean; error?: string; intimationId?: string } | null;

export async function submitIntimationAction(_prev: IntimationState, formData: FormData): Promise<IntimationState> {
  let userId = "";
  try {
    ({ userId } = await requireRoles("FRANCHISE"));

    const rupees = Number(formData.get("rupees"));
    const method = String(formData.get("method")) as (typeof METHODS)[number];
    const utr = String(formData.get("utr") ?? "").trim();
    const paidOn = String(formData.get("paidOn") || "");
    const screenshot = formData.get("screenshot");

    if (!Number.isFinite(rupees) || rupees < 100 || rupees > 200000) {
      return { error: "Amount ₹100–₹2,00,000 ke beech rakhein." };
    }
    if (!METHODS.includes(method)) return { error: "Method sahi chunein." };
    if (method !== "CASH" && utr.length < 4) return { error: "UPI/NEFT/IMPS ke liye UTR/ref number zaroori hai." };

    const me = await db.user.findUnique({
      where: { id: userId },
      select: { franchiseId: true },
    });
    if (!me?.franchiseId) return { error: "Aapka centre link nahi hai." };

    let screenshotKey: string | null = null;
    if (screenshot instanceof File && screenshot.size > 0) {
      if (!isStorageConfigured()) return { error: "Storage configure nahi hai — screenshot upload abhi possible nahi." };
      if (screenshot.size > MAX_SCREENSHOT_BYTES) return { error: "Screenshot 5MB se chhota hona chahiye." };
      if (!["image/jpeg", "image/png", "image/jpg"].includes(screenshot.type)) return { error: "Sirf JPG/PNG allowed hai." };
      const buf = Buffer.from(await screenshot.arrayBuffer());
      screenshotKey = await putPrivateObject(
        `intimations/${me.franchiseId}/${Date.now()}-${screenshot.name.replace(/[^\w.-]+/g, "_")}`,
        buf,
        screenshot.type,
      );
    }

    const intimation = await db.paymentIntimation.create({
      data: {
        franchiseId: me.franchiseId,
        amountPaise: Math.round(rupees * 100),
        method,
        utr,
        paidOn: paidOn ? new Date(paidOn) : null,
        screenshotKey,
        status: "PENDING",
      },
    });

    return { ok: true, intimationId: intimation.id };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Intimation submit nahi hui.";
    return { error: msg };
  }
}