"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitIntimationAction, type IntimationState } from "@/modules/payment/partner.actions";

const METHODS = ["UPI", "NEFT", "IMPS", "CASH"] as const;

export function IntimationForm() {
  const [state, formAction, pending] = useActionState<IntimationState, FormData>(submitIntimationAction, null);

  if (state?.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-500/30 dark:bg-emerald-950/30">
        <p className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">✓ Intimation submitted</p>
        <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
          Admin jaldi review karega. Approval ke baad wallet me credit hoga.
        </p>
        <Link href="/partner/wallet" className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-500">
          Back to Wallet
        </Link>
      </div>
    );
  }

  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {state?.error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200">
          {state.error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Amount (₹)</label>
          <input name="rupees" type="number" min={100} max={200000} required placeholder="e.g. 5000" className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Payment Method</label>
          <select name="method" required className={input}>
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">UTR / Reference Number</label>
          <input name="utr" required placeholder="CASH ke liye bhi kuchh reference daalein" className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Paid On (optional)</label>
          <input name="paidOn" type="date" className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Screenshot (optional, max 5MB)</label>
          <input name="screenshot" type="file" accept="image/jpeg,image/png,image/jpg" className="mt-1.5 block text-sm" />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-semibold">Note:</p>
        <p className="mt-1">Admin approval ke baad hi wallet me credit hoga. Usually 1 working din me process hota hai. Jaldi approval ke liye UTR ke saath WhatsApp par bhi inform karein.</p>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <Link href="/partner/wallet" className="text-sm text-slate-600 hover:underline dark:text-slate-400">Cancel</Link>
        <button type="submit" disabled={pending} className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 disabled:opacity-60">
          {pending ? "Submitting..." : "Submit for Approval"}
        </button>
      </div>
    </form>
  );
}