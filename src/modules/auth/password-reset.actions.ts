"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/infra/db";
import { sendMail } from "@/lib/infra/mail";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";
import bcrypt from "bcryptjs";
import { env } from "@/lib/env";

export type ForgotState = { ok?: boolean; message?: string; error?: string } | null;

export async function forgotPasswordAction(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const ip = await clientIp();
  if (!(await rateLimit(`rl:forgot:${ip}`, 3, 3600))) {
    return { error: "Bahut saari requests — 1 hour baad try karein." };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { error: "Valid email address bharein." };

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    // Security: user exist karta hai ya nahi, ye leak mat karo
    return { ok: true, message: "Agar account exist karta hai to reset link email par bheja gaya hai." };
  }

  // Token generate (64 hex chars, 1 hour expiry)
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt },
  });

  const resetUrl = `${env.APP_URL}/reset-password/${token}`;
  await sendMail(
    email,
    "Password reset link — EduSkillVision",
    `<p>Namaste ${user.name},</p>
     <p>Aapne password reset request kiya hai. Neeche diye link par click karein:</p>
     <p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#0A2540;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p>
     <p>Link 1 hour me expire ho jayega. Agar aapne request nahi kiya to ise ignore karein.</p>
     <p style="color:#666;font-size:12px">Security: ye link sirf ek baar use hoga.</p>`,
  );

  return { ok: true, message: "Agar account exist karta hai to reset link email par bheja gaya hai." };
}

export type ResetState = { ok?: boolean; error?: string } | null;

export async function resetPasswordAction(token: string, formData: FormData): Promise<ResetState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { error: "Password kam se kam 8 characters ka hona chahiye." };
  if (password !== confirm) return { error: "Dono passwords match nahi kar rahe." };

  const resetRecord = await db.passwordResetToken.findUnique({ where: { token } });
  if (!resetRecord || resetRecord.expiresAt < new Date() || resetRecord.usedAt) {
    return { error: "Link expired ya already use ho chuka hai. Naya request karein." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: resetRecord.userId }, data: { passwordHash } });
    await tx.passwordResetToken.update({ where: { id: resetRecord.id }, data: { usedAt: new Date() } });
  });

  return { ok: true };
}