"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { emit } from "@/modules/notification/service";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";
import { PRICE_KEY, getActivePrice } from "./service";

export async function updatePriceAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN");
    const rupees = String(formData.get("rupees") ?? "").trim();
    const effectiveFromRaw = String(formData.get("effectiveFrom") ?? "").trim();
    const note = String(formData.get("note") ?? "").trim() || null;

    if (!/^\d+(\.\d{1,2})?$/.test(rupees)) {
      throw new Error("Enter a valid price, such as 250 or 250.50.");
    }

    const newPaise = Math.round(parseFloat(rupees) * 100);
    if (newPaise < 100 || newPaise > 1000000) {
      throw new Error("Price must be between ₹1 and ₹10,000.");
    }

    const effectiveFrom = new Date(`${effectiveFromRaw}T00:00:00`);
    if (Number.isNaN(effectiveFrom.getTime())) {
      throw new Error("Enter a valid effective date.");
    }

    const minDate = new Date();
    minDate.setDate(minDate.getDate() + 1); // At least 1 day notice for partners
    if (effectiveFrom < minDate) {
      throw new Error(
        "Effective date must be at least tomorrow to satisfy the notice period."
      );
    }

    const current = await getActivePrice();
    if (!current) {
      throw new Error("Active price configuration missing. Run the seed script.");
    }
    if (current.valuePaise === newPaise) {
      throw new Error("New price matches the current active price.");
    }

    await db.$transaction(async (tx) => {
      await tx.priceConfig.create({
        data: { key: PRICE_KEY, valuePaise: newPaise, effectiveFrom, note },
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
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      redirect(
        `/admin/pricing?error=${encodeURIComponent(
          "A price is already scheduled for that effective date."
        )}`
      );
    }
    const msg = e instanceof Error ? e.message : "Something went wrong.";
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


const OTP_CHANNELS = ["email", "whatsapp"] as const;

export async function updateOtpChannelAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const channel = String(formData.get("channel") ?? "");
    if (!(OTP_CHANNELS as readonly string[]).includes(channel)) {
      throw new Error("Galat channel selected.");
    }

    await db.appSetting.upsert({
      where: { key: "STUDENT_OTP_CHANNEL" },
      update: { value: channel },
      create: { key: "STUDENT_OTP_CHANNEL", value: channel },
    });

    await logAudit(userId, "settings.otp_channel", "AppSetting", "STUDENT_OTP_CHANNEL", { channel });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Save fail hua.";
    redirect(`/admin/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/settings");
  redirect("/admin/settings?ok=otp-channel-saved");
}


export async function updateRenewalSettingsAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN");
    const settings = [
      ["AFFILIATION_INITIAL_FEE", String(Math.round(Number(formData.get("initialFee")) * 100))],
      ["AFFILIATION_RENEWAL_FEE", String(Math.round(Number(formData.get("renewalFee")) * 100))],
      ["AFFILIATION_VALIDITY_DAYS", String(formData.get("validityDays") ?? "365")],
      ["GRACE_PERIOD_DAYS", String(formData.get("graceDays") ?? "15")],
    ] as const;
    for (const [key, value] of settings) {
      await db.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }
    await logAudit(userId, "settings.renewal_updated", "AppSetting", "renewal");
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Settings save fail.";
    redirect(`/admin/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/settings");
  redirect("/admin/settings?ok=renewal-saved");
}