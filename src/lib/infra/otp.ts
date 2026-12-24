import { randomInt } from "node:crypto";
import { getRedis } from "./redis";
import { sendOtpSms } from "./sms";

const OTP_TTL_SEC = 300;
const RESEND_COOLDOWN_SEC = 60;
const MAX_VERIFY_ATTEMPTS = 5;

export async function generateAndSendOtp(
  phone: string
): Promise<{ ok: boolean; error?: string }> {
  const r = getRedis();
  const key = `otp:${phone}`;
  const ttl = await r.ttl(key);
  if (ttl > OTP_TTL_SEC - RESEND_COOLDOWN_SEC) {
    return {
      ok: false,
      error: `An OTP is already active. Try again in ${ttl} seconds.`,
    };
  }

  const otp = randomInt(100000, 999999).toString();
  await r.setex(key, OTP_TTL_SEC, otp);

  const sent = await sendOtpSms(phone, otp);
  if (!sent.ok) {
    await r.del(key);
    return { ok: false, error: sent.error };
  }
  return { ok: true };
}

export async function verifyOtp(
  phone: string,
  otp: string
): Promise<{ ok: boolean; error?: string }> {
  const r = getRedis();
  const key = `otp:${phone}`;
  const attemptsKey = `otp:attempts:${phone}`;

  const stored = await r.get(key);
  if (!stored) {
    return { ok: false, error: "OTP has expired or was not requested." };
  }

  const attempts = await r.incr(attemptsKey);
  if (attempts === 1) await r.expire(attemptsKey, OTP_TTL_SEC);

  if (stored !== otp) {
    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      await r.del(key);
      await r.del(attemptsKey);
      return {
        ok: false,
        error: "Too many invalid attempts. Request a new OTP.",
      };
    }
    return {
      ok: false,
      error: `Invalid OTP. ${MAX_VERIFY_ATTEMPTS - attempts} attempts remaining.`,
    };
  }

  await r.del(key);
  await r.del(attemptsKey);
  return { ok: true };
}
