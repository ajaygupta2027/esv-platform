import Link from "next/link";
import type { FranchiseStatus } from "@prisma/client";
import { db } from "@/lib/infra/db";
import { listApplications } from "@/modules/franchise/service";
import { StatusBadge, Pager, Banner, TestBadge } from "@/components/admin/bits";
import { FileCheck2, Clock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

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

  // ✅ Stats exclude test accounts
  const [pending, underReview, approved, rejected, changesRequested] = await Promise.all([
    db.franchise.count({ where: { status: "SUBMITTED", isTestAccount: false } }),
    db.franchise.count({ where: { status: "UNDER_REVIEW", isTestAccount: false } }),
    db.franchise.count({ where: { status: "APPROVED", isTestAccount: false } }),
    db.franchise.count({ where: { status: "REJECTED", isTestAccount: false } }),
    db.franchise.count({ where: { status: "CHANGES_REQUESTED", isTestAccount: false } }),
  ]);

  const stats = [
    { label: "Pending", value: pending, icon: Clock, color: "blue" },
    { label: "Under Review", value: underReview, icon: FileCheck2, color: "amber" },
    { label: "Approved", value: approved, icon: CheckCircle2, color: "emerald" },
    { label: "Rejected", value: rejected, icon: XCircle, color: "rose" },
    { label: "Changes", value: changesRequested, icon: AlertCircle, color: "orange" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Onboarding Queue
        </p>
        <h1 className="mt-1 text-2xl font-bold">Franchise Applications</h1>
        <p className="mt-1 text-sm text-slate-300">
          Review submitted centres, verify documents, and approve or request revisions.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-3 sm:grid-cols-5">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Link
            key={label}
            href={`/admin/applications${label === "Pending" ? "?status=SUBMITTED" : label === "Under Review" ? "?status=UNDER_REVIEW" : label === "Approved" ? "?status=APPROVED" : label === "Rejected" ? "?status=REJECTED" : "?status=CHANGES_REQUESTED"}`}
            className={`rounded-xl border-2 border-${color}-200 bg-${color}-50 p-4 transition hover:-translate-y-0.5 dark:border-${color}-500/30 dark:bg-${color}-950/20`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-semibold uppercase tracking-wider text-${color}-700 dark:text-${color}-300`}>{label}</p>
                <p className={`mt-1 font-display text-2xl font-bold text-${color}-900 dark:text-${color}-100`}>{value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-${color}-500 to-${color}-700 text-white`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (sp.status ?? "ALL") === f;
          return (
            <Link
              key={f}
              href={`/admin/applications${f === "ALL" ? "" : `?status=${f}`}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${active
                  ? "bg-gradient-to-r from-[#0b132b] to-indigo-700 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
            >
              {f.replace(/_/g, " ").toLowerCase()}
            </Link>
          );
        })}
      </div>

      {/* Applications Table */}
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
                    <Link className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-amber-400" href={`/admin/applications/${r.id}`}>
                      {r.instituteName}
                    </Link>
                    {r.isTestAccount && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">TEST</span>}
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