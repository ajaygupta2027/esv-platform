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
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Franchise applications
      </h1>
      <Banner ok={sp.ok} error={sp.error} />

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/applications${f === "ALL" ? "" : `?status=${f}`}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              (sp.status ?? "ALL") === f
                ? "bg-navy-900 text-white"
                : "border border-navy-900/20 text-navy-700"
            }`}
          >
            {f.replace(/_/g, " ").toLowerCase()}
          </Link>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Application</th>
              <th className="px-4 py-2">Institute</th>
              <th className="px-4 py-2">Owner</th>
              <th className="px-4 py-2">City</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-mono text-xs">
                  {r.applicationNo}
                </td>
                <td className="px-4 py-2">
                  <Link
                    className="font-semibold text-navy-900 underline"
                    href={`/admin/applications/${r.id}`}
                  >
                    {r.instituteName}
                  </Link>
                </td>
                <td className="px-4 py-2">{r.ownerName}</td>
                <td className="px-4 py-2">{r.city}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-4 py-2 text-xs">
                  {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-navy-700/60"
                >
                  Koi application nahi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pager
        page={page}
        total={total}
        take={take}
        base="/admin/applications"
        query={status ? `status=${status}` : ""}
      />
    </>
  );
}
