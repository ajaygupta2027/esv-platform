"use client";

import { useActionState } from "react";
import { submitRenewalAction, type RenewalState } from "@/modules/renewal/partner.actions";

const METHODS = ["UPI", "NEFT", "IMPS", "CASH"] as const;

export function RenewalForm({ franchiseId, amountPaise, validFrom, validDays }: {
    franchiseId: string;
    amountPaise: number;
    validFrom: Date;
    validDays: number;
}) {
    const [state, formAction, pending] = useActionState<RenewalState, FormData>(submitRenewalAction, null);

    const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

    if (state?.ok) {
        return (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-500/30 dark:bg-emerald-950/30">
                <p className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">✓ Renewal Submitted</p>
                <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                    Admin jaldi review karega. Approval ke baad affiliation validity extend hogi.
                </p>
            </div>
        );
    }

    const validUntil = new Date(validFrom.getTime() + validDays * 24 * 60 * 60 * 1000);

    return (
        <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <input type="hidden" name="franchiseId" value={franchiseId} />
            <input type="hidden" name="amountPaise" value={amountPaise} />
            <input type="hidden" name="validFrom" value={validFrom.toISOString()} />
            <input type="hidden" name="validDays" value={validDays} />

            <h2 className="text-base font-bold text-slate-900 dark:text-white">Submit Renewal Payment</h2>
            <p className="mt-1 text-xs text-slate-500">Payment karne ke baad details submit karein — admin approve karega.</p>

            {state?.error && (
                <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200">
                    {state.error}
                </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">Renewal Summary</p>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                        <dt className="text-slate-600 dark:text-slate-400">Amount</dt>
                        <dd className="font-mono font-bold text-amber-600 dark:text-amber-400">₹{(amountPaise / 100).toLocaleString("en-IN")}</dd>
                        <dt className="text-slate-600 dark:text-slate-400">Valid From</dt>
                        <dd className="font-mono">{validFrom.toLocaleDateString("en-IN")}</dd>
                        <dt className="text-slate-600 dark:text-slate-400">Valid Until</dt>
                        <dd className="font-mono">{validUntil.toLocaleDateString("en-IN")}</dd>
                        <dt className="text-slate-600 dark:text-slate-400">Extension</dt>
                        <dd className="font-mono">{validDays} days</dd>
                    </dl>
                </div>

                <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Payment Method *</label>
                    <select name="method" required className={input}>
                        {METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">UTR / Reference *</label>
                    <input name="utr" required placeholder="Transaction reference number" className={input} />
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Paid On *</label>
                    <input name="paidOn" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={input} />
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Screenshot (optional, max 5MB)</label>
                    <input name="screenshot" type="file" accept="image/jpeg,image/png" className="mt-1.5 block text-sm" />
                </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
                <p className="text-xs text-slate-500">Approval usually within 1 working day.</p>
                <button type="submit" disabled={pending} className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105 disabled:opacity-60">
                    {pending ? "Submitting..." : "Submit for Approval"}
                </button>
            </div>
        </form>
    );
}