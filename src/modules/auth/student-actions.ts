"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { db } from "@/lib/infra/db";
import { generateAndSendOtp } from "@/lib/infra/otp";
import { signIn } from "./auth";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";

export type OtpState = { error?: string; message?: string } | null;

export async function sendOtpAction(
  _prev: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const ip = await clientIp();
  if (!(await rateLimit(`rl:otp:${ip}`, 3, 600))) {
    return { error: "Bahut saari koshish — 10 minute baad try karein." };
  }

  const phone = String(formData.get("phone") ?? "").trim();
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return { error: "Enter a valid 10-digit Indian mobile number." };
  }

  const student = await db.student.findFirst({
    where: { phone },
    select: { id: true, email: true }, // email OTP channel ke liye chahiye
  });
  if (!student) {
    return {
      error: "No student record matches this number. Please contact your training centre.",
    };
  }

  const res = await generateAndSendOtp(phone, student.email);
  if (!res.ok) return { error: res.error ?? "Failed to send OTP." };

  const where =
    res.channel === "email"
      ? "your registered email"
      : res.channel === "whatsapp"
        ? `WhatsApp on ${phone}`
        : "the dev console (test mode)";
  return { message: `OTP sent to ${where} (valid for 5 minutes).` };
}

export async function studentLoginAction(
  _prev: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const phone = String(formData.get("phone") ?? "").trim();
  const otp = String(formData.get("otp") ?? "").trim();
  try {
    await signIn("credentials", { phone, otp, redirect: false });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Invalid or expired OTP." };
    }
    throw e;
  }
  redirect("/student");
}