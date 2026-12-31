"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";

/** Server component form ke liye single-arg signature (redirect pattern). */
export async function changeAdminPasswordAction(formData: FormData): Promise<void> {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const current = String(formData.get("current") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (!current) throw new Error("Current password bharein.");
    if (password.length < 8) throw new Error("Naya password kam se kam 8 characters ka hona chahiye.");
    if (password !== confirm) throw new Error("Dono passwords match nahi kar rahe.");
    if (current === password) throw new Error("Naya password purane se alag hona chahiye.");

    const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!user?.passwordHash) throw new Error("Password hash missing.");

    const ok = await bcrypt.compare(current, user.passwordHash);
    if (!ok) throw new Error("Current password galat hai.");

    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.update({ where: { id: userId }, data: { passwordHash } });
    await logAudit(userId, "admin.password.changed", "User", userId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Password change fail hua.";
    redirect(`/admin/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/settings");
  redirect("/admin/settings?ok=admin-password-changed");
}