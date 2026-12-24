"use client";

import { importEnrollmentsAction } from "@/modules/enrollment/actions";

export function CsvImportForm({ error }: { error?: string | null }) {
  return (
    <form
      action={importEnrollmentsAction}
      className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      <div>
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          CSV File (up to 200 rows, max 512 KB)
        </label>
        <input
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          className="mt-1.5 block text-sm text-slate-700 dark:text-slate-300"
        />
      </div>
      <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
{`studentName,fatherName,phone,email,courseSlug,grade
Ravi Kumar,Ram Naresh,9876543210,ravi@mail.com,dca,A
Meena Devi,,9876500000,,tally-gst,A+`}
      </pre>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Match <code>courseSlug</code> to active slugs in Courses. Invalid rows
        are skipped and summarized in the banner.
      </p>
      <button
        type="submit"
        className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105"
      >
        Import CSV
      </button>
    </form>
  );
}
