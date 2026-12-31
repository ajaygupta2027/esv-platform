"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "@/modules/auth/actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    null
  );

  // Local state for preserving email/password across 2FA re-renders
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const isTotpMode = Boolean(state?.needsTotp);

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2342] focus:ring-2 focus:ring-[#0f2342]/15 focus:outline-none";

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-slate-900 grid lg:grid-cols-2">
      {/* Left Brand Panel */}
      <section className="hidden lg:flex flex-col justify-between bg-[#0f2342] text-white p-12 relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-300/30 text-amber-300">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
              <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
              <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
              <path d="M10 6h4" /><path d="M10 10h4" /><path d="M10 14h4" /><path d="M10 18h4" />
            </svg>
          </div>
          <div>
            <p className="font-[family-name:var(--font-playfair)] text-xl font-semibold tracking-tight">EduSkillVision</p>
            <p className="text-xs text-slate-300 tracking-wide">Franchise &amp; Skill Certification Network</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-medium text-amber-200">
            ISO 9001:2015 Certified &bull; MSME Registered
          </span>
          <h1 className="font-[family-name:var(--font-playfair)] text-4xl leading-tight font-semibold">
            Verified vocational training across India.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Sign in to manage franchise centers, wallet credits, student enrollments, and digitally verifiable course certificates.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-6 text-xs text-slate-300">
          <span>Portals: Admin &bull; Franchise Partner &bull; Student</span>
          <Link href="/" className="text-amber-300 hover:text-amber-200 underline underline-offset-4">Back to Home</Link>
        </div>
      </section>

      {/* Right Login Card */}
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm">
          <div className="lg:hidden mb-6 flex items-center justify-between">
            <div>
              <p className="font-[family-name:var(--font-playfair)] text-lg font-semibold text-[#0f2342]">EduSkillVision</p>
              <p className="text-[11px] text-slate-500">ISO 9001:2015 &bull; MSME Registered</p>
            </div>
            <Link href="/" className="text-xs font-medium text-[#0f2342] hover:underline">Home</Link>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              {isTotpMode ? "Two-Factor Verification" : "Portal Sign In"}
            </div>
            <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold text-[#0f2342]">
              {isTotpMode ? "Verify your identity" : "Welcome back"}
            </h2>
            <p className="text-sm text-slate-600">
              {isTotpMode
                ? "Enter the 6-digit code from your authenticator app."
                : "Enter your registered credentials to continue to your dashboard."}
            </p>
          </div>

          <form action={formAction} className="mt-6 space-y-4">
            {/* Email field — hidden in TOTP mode but value preserved for re-submit */}
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="password" value={password} />

            {!isTotpMode && (
              <>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-800">Email address</label>
                  <input
                    id="email"
                    name="email-visible"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={input}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-800">Password</label>
                  <input
                    id="password"
                    name="password-visible"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={input}
                  />
                </div>

                <div className="mt-4 text-right">
                  <Link href="/forgot-password" className="text-xs text-slate-600 underline">Forgot your password?</Link>
                </div>
              </>
            )}

            {/* 2FA Code field — only visible when needsTotp is true */}
            {isTotpMode && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <svg className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Authenticator code required</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      Open Google Authenticator, Authy, ya aapka 2FA app aur 6-digit code yahan daalein.
                    </p>
                  </div>
                </div>
                <div>
                  <label htmlFor="totpCode" className="block text-sm font-medium text-slate-800">6-digit verification code</label>
                  <input
                    id="totpCode"
                    name="totpCode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    placeholder="• • • • • •"
                    className="mt-1.5 w-full rounded-xl border-2 border-amber-300 bg-white px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.5em] text-slate-900 placeholder:text-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {state?.error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2342] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#173563] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {pending
                  ? (isTotpMode ? "Verifying code..." : "Signing in...")
                  : (isTotpMode ? "Verify & Sign In" : "Sign in to Portal")}
              </span>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
              </svg>
            </button>

            {isTotpMode && (
              <button
                type="button"
                onClick={() => { setEmail(""); setPassword(""); }}
                className="w-full text-xs text-slate-500 underline hover:text-slate-700"
              >
                ← Back to email & password
              </button>
            )}

            {!isTotpMode && (
              <p className="mt-4 text-center text-xs text-slate-500">
                Student?{" "}
                <Link href="/student-login" className="underline">Sign in with OTP</Link>
              </p>
            )}
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
            <span>Role-protected RBAC session</span>
            <span>Need certificate check? Use Home</span>
          </div>
        </div>
      </section>
    </main>
  );
}