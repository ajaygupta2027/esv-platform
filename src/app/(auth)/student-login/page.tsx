// src/app/(auth)/student-login/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { StudentOtpForm } from "@/components/auth/student-otp-form";

export const metadata: Metadata = { title: "Student Login" };

export default function StudentLoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-gradient-to-br from-[#070b14] via-[#0e1b3a] to-[#162854] px-4">
      <div className="w-full max-w-sm">
        <p className="text-2xl font-extrabold tracking-tight text-white">
          Edu<span className="text-amber-400">Skill</span>Vision
        </p>
        <p className="mt-1 text-sm text-slate-300">
          Student portal sign-in via one-time passcode
        </p>
        <StudentOtpForm />
        <p className="mt-4 text-center text-xs text-slate-400">
          Staff or partner?{" "}
          <Link href="/login" className="underline hover:text-white">
            Sign in here
          </Link>
        </p>
      </div>
    </main>
  );
}
