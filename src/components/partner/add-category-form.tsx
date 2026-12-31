"use client";

import { useActionState } from "react";
import { requestCategoryAction, type CategoryRequestState } from "@/modules/partner/category.actions";

type CategoryOpt = { id: string; name: string; description?: string | null };

export function AddCategoryForm({
  franchiseId,
  availableCategories,
  additionalFee,
}: {
  franchiseId: string;
  availableCategories: CategoryOpt[];
  additionalFee: number;
}) {
  const [state, formAction, pending] = useActionState<CategoryRequestState, FormData>(requestCategoryAction, null);

  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  if (state?.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-500/30 dark:bg-emerald-950/30">
        <p className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">✓ Category Request Submitted</p>
        <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
          Admin review karega. Approval ke baad wallet se ₹{additionalFee} deduct honge aur nayi category enable ho jayegi.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <input type="hidden" name="franchiseId" value={franchiseId} />
      <input type="hidden" name="additionalFee" value={Math.round(additionalFee * 100)} />

      {state?.error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200">
          {state.error}
        </p>
      )}

      <h2 className="text-base font-bold text-slate-900 dark:text-white">Available Categories</h2>
      <p className="mt-1 text-xs text-slate-500">Jo categories aapke account me abhi nahi hain</p>

      <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
        {availableCategories.map((c) => (
          <label key={c.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-amber-300 dark:border-slate-700 dark:bg-slate-800/60">
            <input type="radio" name="categoryId" value={c.id} required className="mt-1 accent-amber-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.name}</p>
              {c.description && <p className="mt-0.5 text-xs text-slate-500">{c.description}</p>}
            </div>
          </label>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Additional Category Fee</p>
        <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
          Nayi category add karne par <b>₹{additionalFee.toLocaleString("en-IN")}</b> aapke wallet se deduct honge (admin approval ke baad).
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Request Category Addition"}
      </button>
    </form>
  );
}