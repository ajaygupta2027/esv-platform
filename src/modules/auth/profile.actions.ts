"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";

export async function updateProfileAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim() || null;

    if (name.length < 2) throw new Error("Naam kam se kam 2 characters ka rakhein.");
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      throw new Error("10-digit valid Indian mobile number bharein.");
    }

    await db.user.update({
      where: { id: userId },
      data: { name, phone },
    });

    await logAudit(userId, "admin.profile_updated", "User", userId, { name });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Profile update fail hua.";
    redirect(`/admin/profile?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/admin", "layout");
  redirect("/admin/profile?ok=profile-updated");
}

export async function changePasswordAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (newPassword.length < 8) {
      throw new Error("Naya password kam se kam 8 characters ka hona chahiye.");
    }
    if (newPassword !== confirmPassword) {
      throw new Error("Naya password aur confirm password match nahi kar rahe.");
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user?.passwordHash) {
      throw new Error("Account me password set nahi hai.");
    }

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new Error("Current password galat hai.");

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await logAudit(userId, "admin.password_changed", "User", userId);
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Password change fail hua.";
    redirect(`/admin/profile?error=${encodeURIComponent(msg)}`);
  }

  redirect("/admin/profile?ok=password-changed");
}
