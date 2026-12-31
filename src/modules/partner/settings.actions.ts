"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";

export async function updatePartnerProfileAction(formData: FormData): Promise<void> {
  let userId = "";
  try {
    ({ userId } = await requireRoles("FRANCHISE"));
    const name = String(formData.get("name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const contactName = String(formData.get("contactName") ?? "").trim();

    if (name.length < 3) throw new Error("Naam kam se kam 3 characters ka hona chahiye.");
    if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new Error("Mobile number galat hai.");

    await db.user.update({ where: { id: userId }, data: { name, phone: phone || null } });

    const fr = await db.franchise.findFirst({
      where: { users: { some: { id: userId } } },
      select: { id: true },
    });
    if (fr && contactName) {
      await db.franchise.update({ where: { id: fr.id }, data: { ownerName: contactName } });
    }

    await logAudit(userId, "profile.updated", "User", userId, { name, phone });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Profile update fail hua.";
    redirect(`/partner/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/settings");
  revalidatePath("/partner");
  redirect("/partner/settings?ok=profile-saved");
}

export async function changePartnerPasswordAction(formData: FormData): Promise<void> {
  let userId = "";
  try {
    ({ userId } = await requireRoles("FRANCHISE"));
    const current = String(formData.get("current") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (!current) throw new Error("Current password bharein.");
    if (password.length < 8) throw new Error("Naya password kam se kam 8 characters ka hona chahiye.");
    if (password !== confirm) throw new Error("Dono passwords match nahi kar rahe.");
    if (current === password) throw new Error("Naya password purane se alag hona chahiye.");

    const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!user?.passwordHash) throw new Error("Aapke account ka password set nahi hai.");

    const ok = await bcrypt.compare(current, user.passwordHash);
    if (!ok) throw new Error("Current password galat hai.");

    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.update({ where: { id: userId }, data: { passwordHash } });
    await logAudit(userId, "password.changed", "User", userId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Password change fail hua.";
    redirect(`/partner/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/settings");
  redirect("/partner/settings?ok=password-changed");
}

export async function updateNotificationPrefsAction(formData: FormData): Promise<void> {
  let userId = "";
  try {
    ({ userId } = await requireRoles("FRANCHISE"));
    const emailOn = formData.get("emailNotif") === "on";
    const inappOn = formData.get("inappNotif") === "on";

    await db.appSetting.upsert({
      where: { key: `notif_prefs_${userId}` },
      update: { value: JSON.stringify({ email: emailOn, inapp: inappOn }) },
      create: { key: `notif_prefs_${userId}`, value: JSON.stringify({ email: emailOn, inapp: inappOn }) },
    });
    await logAudit(userId, "notification.prefs.updated", "AppSetting", userId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Preferences save fail.";
    redirect(`/partner/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/settings");
  redirect("/partner/settings?ok=prefs-saved");
}