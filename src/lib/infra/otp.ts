import { randomInt } from "node:crypto";
import { getRedis } from "./redis";
import { db } from "./db";
import { sendMail } from "./mail";
import { bodyHtml } from "@/modules/notification/render";
import { sendWhatsAppTemplate } from "@/modules/notification/adapters/whatsapp";

const OTP_TTL_SEC = 300; // 5 minutes
const RESEND_COOLDOWN_SEC = 60;
const MAX_VERIFY_ATTEMPTS = 5;

export type OtpChannel = "email" | "whatsapp";

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

async function preferredChannel(): Promise<OtpChannel> {
  const row = await db.appSetting.findUnique({ where: { key: "STUDENT_OTP_CHANNEL" } });
  return row?.value === "whatsapp" ? "whatsapp" : "email";
}

export async function sendOtpToStudent(opts: {
  phone: string;
  email: string | null;
  otp: string;
}): Promise<{ ok: boolean; channel?: OtpChannel | "console"; error?: string }> {
  const phone = normalizePhone(opts.phone);
  const pref = await preferredChannel();
  const chain: OtpChannel[] = Array.from(new Set<OtpChannel>([pref, "whatsapp", "email"]));

  for (const ch of chain) {
    if (ch === "whatsapp") {
      const tpl = await db.notificationTemplate.findFirst({
        where: { channel: "WHATSAPP", eventKey: "student.otp", active: true },
      });
      if (!tpl?.providerTemplateId) continue;
      const r = await sendWhatsAppTemplate(phone, tpl.providerTemplateId, { otp: opts.otp });
      if (r.ok) return { ok: true, channel: "whatsapp" };
      continue;
    }

    if (ch === "email") {
      if (!opts.email) continue;
      const r = await sendMail(
        opts.email,
        "EduSkillVision login OTP",
        bodyHtml(`Your login OTP is: ${opts.otp}\nIt expires in 5 minutes. Do not share it with anyone.`),
      );
      if ("skipped" in r && r.skipped) continue;
      return { ok: true, channel: "email" };
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.log(`[otp-dev] ${phone} -> ${opts.otp}`);
    return { ok: true, channel: "console" };
  }

  return {
    ok: false,
    error: "No OTP delivery channel available. Please ask your centre to add your email address.",
  };
}

export async function generateAndSendOtp(
  rawPhone: string,
  email: string | null,
): Promise<{ ok: boolean; channel?: OtpChannel | "console"; error?: string }> {
  const phone = normalizePhone(rawPhone);
  const r = getRedis();
  const key = `otp:${phone}`;

  const ttl = await r.ttl(key);
  const cooldownFloor = OTP_TTL_SEC - RESEND_COOLDOWN_SEC;
  if (ttl > cooldownFloor) {
    const waitSec = ttl - cooldownFloor;
    return {
      ok: false,
      error: `An OTP is already active. Try again in ${waitSec} seconds.`,
    };
  }

  const otp = randomInt(100000, 999999).toString();
  await r.setex(key, OTP_TTL_SEC, String(otp));

  const sent = await sendOtpToStudent({ phone, email, otp });
  if (!sent.ok) {
    await r.del(key);
    return { ok: false, error: sent.error };
  }
  return { ok: true, channel: sent.channel };
}

export async function verifyOtp(
  rawPhone: string,
  rawOtp: string,
): Promise<{ ok: boolean; error?: string }> {
  const phone = normalizePhone(rawPhone);
  const otp = String(rawOtp ?? "").trim();
  const r = getRedis();
  const key = `otp:${phone}`;
  const attemptsKey = `otp:attempts:${phone}`;

  const stored = await r.get(key);
  if (!stored) {
    console.warn("[OTP] Missing or expired key", { key });
    return { ok: false, error: "OTP has expired or was not requested." };
  }

  const attempts = await r.incr(attemptsKey);
  if (attempts === 1) await r.expire(attemptsKey, OTP_TTL_SEC);

  if (String(stored).trim() !== otp) {
    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      await r.del(key);
      await r.del(attemptsKey);
      return { ok: false, error: "Too many invalid attempts. Request a new OTP." };
    }
    console.warn("[OTP] Mismatch", { key, attempts });
    return { ok: false, error: `Invalid OTP. ${MAX_VERIFY_ATTEMPTS - attempts} attempts remaining.` };
  }

  await r.del(key);
  await r.del(attemptsKey);
  return { ok: true };
}
