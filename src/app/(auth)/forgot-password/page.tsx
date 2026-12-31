"use client";

import { useState } from "react";
import Link from "next/link";
import { forgotPasswordAction, type ForgotState } from "@/modules/auth/password-reset.actions";

export default function ForgotPasswordPage() {
    const [state, setState] = useState<ForgotState>(null);
    const [email, setEmail] = useState("");

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const res = await forgotPasswordAction(null, fd);
        setState(res);
    }

    return (
        <main className="grid min-h-dvh place-items-center bg-navy-950 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
                <h1 className="font-display text-2xl font-bold text-navy-900">Password reset</h1>
                <p className="mt-2 text-sm text-navy-700/70">
                    Apna registered email daalein — reset link bhejenge.
                </p>

                {state?.message && (
                    <div className="mt-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-800">
                        {state.message}
                    </div>
                )}
                {state?.error && (
                    <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                        {state.error}
                    </div>
                )}

                {!state?.ok && (
                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label htmlFor="email" className="text-sm font-medium text-navy-900">
                                Email address
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
                        >
                            Reset link bhejein
                        </button>
                    </form>
                )}

                <div className="mt-6 flex justify-between text-xs">
                    <Link href="/login" className="text-navy-700 underline">
                        Login par wapas
                    </Link>
                    <Link href="/student-login" className="text-navy-700 underline">
                        Student login
                    </Link>
                </div>
            </div>
        </main>
    );
}