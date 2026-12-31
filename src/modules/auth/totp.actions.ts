"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { db } from "@/lib/infra/db";
import { requireRoles } from "@/modules/auth/guard";
import { logAudit } from "@/lib/infra/audit";
import { auth } from "@/modules/auth/auth";

export type TotpSetupData = {
  secret: string;
  qrDataUrl: string;
  otpauthUrl: string;
};

export async function generateTotpSecret(): Promise<TotpSetupData> {
  const session = await auth();
  if (!session?.user?.email) throw new Error("Login required");

  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: "EduSkillVision",
    label: session.user.email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  const otpauthUrl = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { width: 256, margin: 2 });

  return {
    secret: secret.base32,
    qrDataUrl,
    otpauthUrl,
  };
}

export async function enableTotpAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN", "FRANCHISE");
    const secret = String(formData.get("secret") ?? "");
    const code = String(formData.get("code") ?? "");

    if (!secret || !code) throw new Error("Secret aur code dono zaroori hain.");

    // Verify code
    const totp = new OTPAuth.TOTP({
      issuer: "EduSkillVision",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });

    const delta = totp.validate({ token: code, window: 1 });
    if (delta === null) throw new Error("Code galat hai — authenticator app check karein.");

    await db.user.update({ where: { id: userId }, data: { totpSecret: secret } });
    await logAudit(userId, "totp.enabled", "User", userId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "2FA enable nahi hua.";
    redirect(`/partner/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/settings");
  revalidatePath("/admin/settings");
  redirect("/partner/settings?ok=2fa-enabled");
}

export async function disableTotpAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN", "FRANCHISE");
    const code = String(formData.get("code") ?? "");
    if (!code) throw new Error("Current code zaroori hai.");

    const user = await db.user.findUnique({ where: { id: userId }, select: { totpSecret: true } });
    if (!user?.totpSecret) throw new Error("2FA enabled nahi hai.");

    const totp = new OTPAuth.TOTP({
      issuer: "EduSkillVision",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(user.totpSecret),
    });

    const delta = totp.validate({ token: code, window: 1 });
    if (delta === null) throw new Error("Code galat hai — 2FA disable nahi hua.");

    await db.user.update({ where: { id: userId }, data: { totpSecret: null } });
    await logAudit(userId, "totp.disabled", "User", userId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "2FA disable nahi hua.";
    redirect(`/partner/settings?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/settings");
  revalidatePath("/admin/settings");
  redirect("/partner/settings?ok=2fa-disabled");
}