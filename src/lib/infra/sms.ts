import { env } from "@/lib/env";

/** Fast2SMS OTP delivery; logs to console in non-production when API key is unset. */
export async function sendOtpSms(
  phone: string,
  otp: string
): Promise<{ ok: boolean; error?: string }> {
  if (!env.FAST2SMS_API_KEY) {
    if (env.NODE_ENV !== "production") {
      console.log(`[otp-dev] ${phone} -> ${otp}`);
      return { ok: true };
    }
    return {
      ok: false,
      error: "SMS service is not configured. Please contact support.",
    };
  }

  const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: {
      authorization: env.FAST2SMS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      route: "otp",
      numbers: phone,
      message: otp,
      flash: 0,
    }),
  });

  if (!res.ok) {
    console.error("[sms] Fast2SMS error:", res.status, await res.text());
    return { ok: false, error: "Failed to dispatch OTP SMS." };
  }

  const json = (await res.json()) as { return?: boolean };
  if (!json.return) return { ok: false, error: "OTP SMS was not delivered." };
  return { ok: true };
}
