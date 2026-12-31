"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { resetPasswordAction, type ResetState } from "@/modules/auth/password-reset.actions";

type Props = { params: Promise<{ token: string }> };

export default function ResetPasswordPage({ params }: Props) {
    const { token } = use(params);
    const router = useRouter();
    const [state, setState] = useState<ResetState>(null);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSubmitting(true);
        const fd = new FormData(e.currentTarget);
        const res = await resetPasswordAction(token, fd);
        setState(res);
        if (res?.ok) {
            setTimeout(() => router.push("/login"), 2000);
        } else {
            setSubmitting(false);
        }
    }

    if (state?.ok) {
        return (
            <main className="grid min-h-dvh place-items-center bg-navy-950 px-4">
                <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
                    <p className="font-display text-2xl font-bold text-green-700">✓ Password updated</p>
                    <p className="mt-3 text-sm text-navy-700">
                        Naye password se login karein. Redirect ho raha hai…
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="grid min-h-dvh place-items-center bg-navy-950 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
                <h1 className="font-display text-2xl font-bold text-navy-900">Naya password set karein</h1>

                {state?.error && (
                    <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                        {state.error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="password" className="text-sm font-medium text-navy-900">
                            Naya password
                        </label>
                        <div className="relative mt-1">
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={8}
                                className="w-full rounded-md border border-navy-900/20 px-3 py-2 pr-16 text-sm focus:border-gold-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-pressed={showPassword}
                                aria-label={showPassword ? "Password chhupayein" : "Password dikhayein"}
                                className="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-semibold text-navy-700 hover:text-navy-950"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                        <p className="mt-1 text-xs text-navy-700/60">Kam se kam 8 characters</p>
                    </div>
                    <div>
                        <label htmlFor="confirm" className="text-sm font-medium text-navy-900">
                            Password confirm karein
                        </label>
                        <div className="relative mt-1">
                            <input
                                id="confirm"
                                name="confirm"
                                type={showConfirm ? "text" : "password"}
                                required
                                minLength={8}
                                className="w-full rounded-md border border-navy-900/20 px-3 py-2 pr-16 text-sm focus:border-gold-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm((prev) => !prev)}
                                aria-pressed={showConfirm}
                                aria-label={showConfirm ? "Confirm password chhupayein" : "Confirm password dikhayein"}
                                className="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-semibold text-navy-700 hover:text-navy-950"
                            >
                                {showConfirm ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                    >
                        {submitting ? "Update ho raha hai…" : "Password update karein"}
                    </button>
                </form>
            </div>
        </main>
    );
}
