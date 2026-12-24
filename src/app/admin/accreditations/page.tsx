// src/app/admin/accreditations/page.tsx
import Link from "next/link";
import { Plus } from "lucide-react";
import { listAccreditations } from "@/modules/accreditation/service";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminAccreditations({ searchParams }: Props) {
  const sp = await searchParams;
  const items = await listAccreditations();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Trust Registry
          </p>
          <h1 className="mt-1 text-2xl font-bold">Accreditations</h1>
        </div>
        <Link
          href="/admin/accreditations/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" /> New Accreditation
        </Link>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Certificate No.</th>
                <th className="px-6 py-3.5">Order</th>
                <th className="px-6 py-3.5">On Certificate</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((a) => (
                <tr
                  key={a.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {a.name}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {a.certNo ?? "-"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {a.order}
                  </td>
                  <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                    {a.showOnCert ? "Yes" : "No"}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400"
                      href={`/admin/accreditations/${a.id}/edit`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
