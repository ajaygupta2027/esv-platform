"use client";

import { saveAccreditationAction } from "@/modules/accreditation/admin.actions";

type Acc = {
  id: string;
  name: string;
  certNo: string | null;
  order: number;
  showOnCert: boolean;
  validFrom: Date | null;
  validTo: Date | null;
  logoKey: string;
} | null;

const d = (v: Date | null | undefined) => (v ? v.toISOString().slice(0, 10) : "");

export function AccreditationForm({
  acc,
  error,
  logoUrl,
}: {
  acc: Acc;
  error?: string | null;
  logoUrl?: string | null;
}) {
  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <form
      action={saveAccreditationAction}
      className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {acc && <input type="hidden" name="id" value={acc.id} />}

      <div>
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Accreditation Name (printed on certificates)
        </label>
        <input
          name="name"
          required
          defaultValue={acc?.name}
          placeholder="ISO 9001:2015 Certified"
          className={input}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Registration / Certificate No.
          </label>
          <input
            name="certNo"
            defaultValue={acc?.certNo ?? ""}
            className={input}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Display Order
          </label>
          <input
            name="order"
            type="number"
            defaultValue={acc?.order ?? 0}
            className={input}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Valid From
          </label>
          <input
            name="validFrom"
            type="date"
            defaultValue={d(acc?.validFrom)}
            className={input}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Valid To
          </label>
          <input
            name="validTo"
            type="date"
            defaultValue={d(acc?.validTo)}
            className={input}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Badge Logo (SVG or PNG, up to 1 MB)
        </label>
        <input
          name="logo"
          type="file"
          accept=".svg,.png"
          className="mt-1.5 block text-sm text-slate-700 dark:text-slate-300"
        />
        {logoUrl && (
          <img
            src={logoUrl}
            alt="Current accreditation logo"
            className="mt-2.5 h-10 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
          />
        )}
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          name="showOnCert"
          defaultChecked={acc?.showOnCert ?? true}
          className="h-4 w-4 accent-amber-500"
        />
        Display on certificates and trust bar
      </label>

      <button
        type="submit"
        className="rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
      >
        Save Accreditation
      </button>
    </form>
  );
}
