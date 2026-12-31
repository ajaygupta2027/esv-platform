"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { db } from "@/lib/infra/db";
import { generateAndSendOtp } from "@/lib/infra/otp";
import { signIn } from "./auth";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";

export type OtpState = { error?: string; message?: string } | null;

function normalizePhone(raw: unknown): string {
  return String(raw ?? "").replace(/\D/g, "").slice(-10);
}

export async function sendOtpAction(
  _prev: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const ip = await clientIp();
  const phone = normalizePhone(formData.get("phone"));

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return { error: "Enter a valid 10-digit Indian mobile number." };
  }

  // Per-phone limit prevents hammering one student; broader per-IP cap protects the endpoint.
  const [phoneAllowed, ipAllowed] = await Promise.all([
    rateLimit(`rl:otp:phone:${phone}`, 3, 600),
    rateLimit(`rl:otp:ip:${ip}`, 15, 600),
  ]);
  if (!phoneAllowed || !ipAllowed) {
    return { error: "Bahut saari koshish — 10 minute baad try karein." };
  }

  const student = await db.student.findFirst({
    where: { phone },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      franchiseId: true,
      user: { select: { id: true, role: true, isActive: true } },
    },
  });
  if (!student) {
    return {
      error:
        "No student record matches this number. Please contact your training centre.",
    };
  }

  let linkedUser = student.user;
  if (linkedUser && linkedUser.role !== "STUDENT") {
    return {
      error:
        "This student account is linked to a non-student user. Contact your centre.",
    };
  }

  if (!linkedUser) {
    const existingByPhone = await db.user.findUnique({
      where: { phone },
      select: { id: true, role: true, isActive: true, studentId: true },
    });

    if (existingByPhone && existingByPhone.role !== "STUDENT") {
      return {
        error:
          "This mobile number is already linked to a staff/franchise account. Contact your centre.",
      };
    }

    if (existingByPhone) {
      linkedUser = await db.user.update({
        where: { id: existingByPhone.id },
        data: {
          studentId: student.id,
          franchiseId: student.franchiseId,
          isActive: existingByPhone.isActive,
        },
        select: { id: true, role: true, isActive: true },
      });
    } else {
      const normalizedEmail = student.email ? student.email.toLowerCase() : null;
      const existingByEmail = normalizedEmail
        ? await db.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true, role: true, isActive: true, studentId: true },
          })
        : null;

      if (existingByEmail && existingByEmail.role !== "STUDENT") {
        return {
          error:
            "This email is already linked to a staff/franchise account. Contact your centre.",
        };
      }

      if (existingByEmail) {
        linkedUser = await db.user.update({
          where: { id: existingByEmail.id },
          data: {
            studentId: student.id,
            franchiseId: student.franchiseId,
            phone,
            isActive: existingByEmail.isActive,
          },
          select: { id: true, role: true, isActive: true },
        });
      } else {
        linkedUser = await db.user.create({
          data: {
            role: "STUDENT",
            name: student.name || "Student",
            email: normalizedEmail,
            phone,
            studentId: student.id,
            franchiseId: student.franchiseId,
            isActive: true,
          },
          select: { id: true, role: true, isActive: true },
        });
      }
    }
  }

  if (!linkedUser.isActive) {
    return {
      error:
        "Student account is not activated yet. Please contact your training centre.",
    };
  }

  const res = await generateAndSendOtp(phone, student.email);
  if (!res.ok) {
    return { error: res.error ?? "Failed to send OTP." };
  }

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
  const phone = normalizePhone(formData.get("phone"));
  const otp = String(formData.get("otp") ?? "").trim();

  if (!/^[6-9]\d{9}$/.test(phone) || !/^\d{6}$/.test(otp)) {
    return { error: "Enter a valid 10-digit mobile number and 6-digit OTP." };
  }

  try {
    const result = await signIn("credentials", {
      phone,
      otp,
      loginType: "student-otp",
      redirect: false,
    });

    if (
      result &&
      typeof result === "object" &&
      "error" in result &&
      result.error
    ) {
      return { error: "Invalid or expired OTP." };
    }
  } catch (e) {
    if (e instanceof AuthError) {
      console.warn("[STUDENT_LOGIN] AuthError:", e.type, e.message);
      return { error: "Invalid or expired OTP." };
    }
    throw e;
  }

  redirect("/student");
}
