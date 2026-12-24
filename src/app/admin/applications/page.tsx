import Link from "next/link";
import type { FranchiseStatus } from "@prisma/client";
import { listApplications } from "@/modules/franchise/service";
import { StatusBadge, Pager, Banner } from "@/components/admin/bits";

const FILTERS: (FranchiseStatus | "ALL")[] = [
  "ALL",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "CHANGES_REQUESTED",
];

type Props = {
  searchParams: Promise<{
    status?: string;
    page?: string;
    ok?: string;
    error?: string;
  }>;
};

export default async function ApplicationsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const status =
    FILTERS.includes((sp.status as FranchiseStatus) ?? "ALL") &&
    sp.status !== "ALL"
      ? (sp.status as FranchiseStatus)
      : undefined;
  const page = Math.max(1, Number(sp.page ?? 1));
  const { items, total, take } = await listApplications(status, page);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Onboarding Queue
        </p>
        <h1 className="mt-1 text-2xl font-bold">Franchise Applications</h1>
        <p className="mt-1 text-sm text-slate-300">
          Review submitted centres, verify documents, and approve or request
          revisions.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (sp.status ?? "ALL") === f;
          return (
            <Link
              key={f}
              href={`/admin/applications${f === "ALL" ? "" : `?status=${f}`}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-[#0b132b] to-indigo-700 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {f.replace(/_/g, " ").toLowerCase()}
            </Link>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Application</th>
                <th className="px-6 py-3.5">Institute</th>
                <th className="px-6 py-3.5">Owner</th>
                <th className="px-6 py-3.5">City</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((r) => (
                <tr
                  key={r.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {r.applicationNo}
                  </td>
                  <td className="px-6 py-3.5">
                    <Link
                      className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-amber-400"
                      href={`/admin/applications/${r.id}`}
                    >
                      {r.instituteName}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                    {r.ownerName}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                    {r.city}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No applications found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pager
        page={page}
        total={total}
        take={take}
        base="/admin/applications"
        query={status ? `status=${status}` : ""}
      />
    </div>
  );
}
