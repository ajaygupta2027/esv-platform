"use client";

import { useActionState, useState } from "react";
import {
  sendOtpAction,
  studentLoginAction,
  type OtpState,
} from "@/modules/auth/student-actions";

export function StudentOtpForm() {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [sendState, sendAction, sendPending] = useActionState<
    OtpState,
    FormData
  >(sendOtpAction, null);
  const [loginState, loginAction, loginPending] = useActionState<
    OtpState,
    FormData
  >(studentLoginAction, null);

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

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
        <button
          type="button"
          onClick={() => {
            setStep("phone");
            setPhone("");
          }}
          className="w-full text-xs text-slate-500 underline dark:text-slate-400"
        >
          Change number or request a new OTP
        </button>
      </form>
    );
  }

  return (
    <form
      action={(fd) => {
        setPhone(String(fd.get("phone") ?? ""));
        sendAction(fd);
      }}
      className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
    >
      {sendState?.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {sendState.error}
        </p>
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
