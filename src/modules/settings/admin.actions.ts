"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { emit } from "@/modules/notification/service";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";
import { PRICE_KEY } from "./service";

export async function updatePriceAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN"); // price change = super admin only
    const rupees = String(formData.get("rupees") ?? "").trim();
    const effectiveFromRaw = String(formData.get("effectiveFrom") ?? "").trim();
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!/^\d+(\.\d{1,2})?$/.test(rupees)) {
      throw new Error("Price sahi format me likhein, jaise 250 ya 250.50");
    }

    const newPaise = Math.round(parseFloat(rupees) * 100);
    if (newPaise < 100 || newPaise > 1000000) {
      throw new Error("Price ₹1 se ₹10,000 ke beech rakhein.");
    }

    const effectiveFrom = new Date(`${effectiveFromRaw}T00:00:00`);
    if (Number.isNaN(effectiveFrom.getTime())) {
      throw new Error("Effective date sahi bharein.");
    }

    const minDate = new Date();
    minDate.setDate(minDate.getDate() + 1); // partners ko kam se kam 1 din ka notice
    if (effectiveFrom < minDate) {
      throw new Error(
        "Effective date kam se kam kal ki honi chahiye (notice period)."
      );
    }

    const current = await db.priceConfig.findUnique({
      where: { key: PRICE_KEY },
    });
    if (!current) throw new Error("Price config missing — seed dobara chalayein.");
    if (current.valuePaise === newPaise) {
      throw new Error("Nayi price purani price jaisi hi hai.");
    }

    await db.$transaction(async (tx) => {
      await tx.priceConfig.update({
        where: { key: PRICE_KEY },
        data: { valuePaise: newPaise, effectiveFrom, note },
      });
      await tx.priceHistory.create({
        data: {
          key: PRICE_KEY,
          oldPaise: current.valuePaise,
          newPaise,
          changedBy: userId,
          noticeSent: false,
        },
      });
    });

    await logAudit(userId, "price.updated", "PriceConfig", PRICE_KEY, {
      oldPaise: current.valuePaise,
      newPaise,
      effectiveFrom,
    });
    await emit("price.updated", {
      oldPaise: current.valuePaise,
      newPaise,
      effectiveFrom: effectiveFrom.toISOString(),
      note,
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Kuch galat ho gaya.";
    redirect(`/admin/pricing?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/admin/pricing");
  redirect("/admin/pricing?ok=updated");
}


export async function updatePlatformSettingsAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN");
    const noticeDays = Number(formData.get("noticeDays") ?? 1);
    const supportEmail = String(formData.get("supportEmail") ?? "").trim();
    const supportPhone = String(formData.get("supportPhone") ?? "").trim();
    const maintenanceNotice =
      String(formData.get("maintenanceNotice") ?? "").trim() || null;

    if (!Number.isInteger(noticeDays) || noticeDays < 1 || noticeDays > 30) {
      throw new Error("Price notice period must be between 1 and 30 days.");
    }
    if (!supportEmail.includes("@")) {
      throw new Error("Enter a valid support email address.");
    }
    if (!/^[6-9]\d{9}$/.test(supportPhone)) {
      throw new Error("Enter a valid 10-digit support mobile number.");
    }

    await logAudit(userId, "settings.platform_updated", "Settings", "PLATFORM", {
      noticeDays,
      supportEmail,
      supportPhone,
      maintenanceNotice,
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Failed to save settings.";
    redirect(`/admin/settings?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/admin/settings");
  redirect("/admin/settings?ok=settings-saved");
}
