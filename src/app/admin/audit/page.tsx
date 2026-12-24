// src/app/admin/audit/page.tsx
import { listAudit } from "@/modules/audit/service";
import { Pager } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ page?: string }> };

export default async function AuditPage({ searchParams }: Props) {
  const page = Math.max(1, Number((await searchParams).page ?? 1));
  const { rows, total, take } = await listAudit(page);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Compliance Trail
        </p>
        <h1 className="mt-1 text-2xl font-bold">Audit Log</h1>
        <p className="mt-1 text-sm text-slate-300">
          Immutable history of administrative actions and targets.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Time</th>
                <th className="px-6 py-3.5">Actor</th>
                <th className="px-6 py-3.5">Action</th>
                <th className="px-6 py-3.5">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {new Date(r.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                    {r.actorName}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-indigo-600 dark:text-amber-400">
                    {r.action}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {r.entity}{" "}
                    {r.entityId ? `${r.entityId.slice(0, 8)}...` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pager page={page} total={total} take={take} base="/admin/audit" />
    </div>
  );
}