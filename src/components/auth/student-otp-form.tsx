"use client";

import { useActionState, useEffect, useState } from "react";
import {
  sendOtpAction,
  studentLoginAction,
  type OtpState,
} from "@/modules/auth/student-actions";

const RESEND_COOLDOWN_SEC = 60;

export function StudentOtpForm() {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [resendLeft, setResendLeft] = useState(0);

  const [sendState, sendAction, sendPending] = useActionState<
    OtpState,
    FormData
  >(sendOtpAction, null);
  const [loginState, loginAction, loginPending] = useActionState<
    OtpState,
    FormData
  >(studentLoginAction, null);

  useEffect(() => {
    if (sendState?.message && phone) {
      setStep("otp");
      setResendLeft(RESEND_COOLDOWN_SEC);
    }
  }, [sendState?.message, phone]);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const timer = window.setInterval(() => {
      setResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendLeft]);

  const activeOtpExists = Boolean(
    sendState?.error && /active|already|sent|wait|cooldown/i.test(sendState.error),
  );

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  function handleResend() {
    if (resendLeft > 0 || sendPending || !phone) return;
    const fd = new FormData();
    fd.set("phone", phone);
    sendAction(fd);
  }

  if (step === "otp") {
    return (
      <form
        action={loginAction}
        className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {loginState?.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
          >
            {loginState.error}
          </p>
        )}
        <p className="text-sm text-slate-600 dark:text-slate-300">
          OTP sent to <strong className="font-mono">{phone}</strong>.
        </p>
        <input type="hidden" name="phone" value={phone} />
        <div>
          <label
            htmlFor="otp"
            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            6-digit OTP
          </label>
          <input
            id="otp"
            name="otp"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
            autoFocus
            className={input}
          />
        </div>
        <button
          type="submit"
          disabled={loginPending}
          className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 disabled:opacity-60"
        >
          {loginPending ? "Verifying..." : "Verify & Sign In"}
        </button>
        <div className="flex items-center justify-between gap-3 pt-1 text-xs">
          <button
            type="button"
            disabled={resendLeft > 0 || sendPending || !phone}
            onClick={handleResend}
            className="text-amber-600 underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-400"
          >
            {sendPending
              ? "Resending..."
              : resendLeft > 0
                ? `Resend OTP in ${resendLeft}s`
                : "Resend OTP"}
          </button>
          <button
            type="button"
            onClick={() => {
              setOtp("");
              setStep("phone");
            }}
            className="text-slate-500 underline dark:text-slate-400"
          >
            Change number
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      action={(fd) => {
        const nextPhone = String(fd.get("phone") ?? "")
          .replace(/\D/g, "")
          .slice(-10);
        setPhone(nextPhone);
        fd.set("phone", nextPhone);
        sendAction(fd);
      }}
      className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
    >
      {sendState?.error && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          <p>{sendState.error}</p>
          {activeOtpExists && phone && (
            <button
              type="button"
              onClick={() => {
                setResendLeft((prev) => (prev > 0 ? prev : RESEND_COOLDOWN_SEC));
                setStep("otp");
              }}
              className="rounded-lg bg-red-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 dark:bg-red-700"
            >
              Enter existing OTP
            </button>
          )}
        </div>
      )}
      {sendState?.message && (
        <>
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            {sendState.message}
          </p>
          <button
            type="button"
            onClick={() => setStep("otp")}
            className="w-full rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            Enter OTP
          </button>
        </>
      )}
      <div>
        <label
          htmlFor="phone"
          className="text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          Registered Mobile Number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          maxLength={10}
          value={phone}
          onChange={(e) =>
            setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
          }
          required
          placeholder="9876543210"
          className={input}
        />
      </div>
      {!sendState?.message && (
        <button
          type="submit"
          disabled={sendPending}
          className="w-full rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {sendPending ? "Sending OTP..." : "Send OTP"}
        </button>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Use the mobile number registered during your centre enrollment.
      </p>
    </form>
  );
}
