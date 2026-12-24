// src/app/admin/franchises/page.tsx
import Link from "next/link";
import { listFranchises } from "@/modules/franchise/service";
import { StatusBadge, Pager, Banner } from "@/components/admin/bits";

type Props = {
  searchParams: Promise<{ page?: string; ok?: string; error?: string }>;
};

export default async function FranchisesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const { items, total, take } = await listFranchises(page);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Network Directory
        </p>
        <h1 className="mt-1 text-2xl font-bold">Affiliated Centres</h1>
        <p className="mt-1 text-sm text-slate-300">
          Inspect wallet balances, activity counts, and suspension controls.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Code</th>
                <th className="px-6 py-3.5">Institute</th>
                <th className="px-6 py-3.5">Location</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Since</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((f) => (
                <tr
                  key={f.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {f.code}
                  </td>
                  <td className="px-6 py-3.5">
                    <Link
                      className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-amber-400"
                      href={`/admin/franchises/${f.id}`}
                    >
                      {f.instituteName}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                    {f.city}, {f.state}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={f.status} />
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                    {new Date(f.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pager page={page} total={total} take={take} base="/admin/franchises" />
    </div>
  );
}
