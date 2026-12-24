import { listAudit } from "@/modules/audit/service";
import { Pager } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ page?: string }> };

export default async function AuditPage({ searchParams }: Props) {
  const page = Math.max(1, Number((await searchParams).page ?? 1));
  const { rows, total, take } = await listAudit(page);

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Audit log
      </h1>
      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Time</th>
              <th className="px-4 py-2">Actor</th>
              <th className="px-4 py-2">Action</th>
              <th className="px-4 py-2">Entity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 text-xs">
                  {new Date(r.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-2">{r.actorName}</td>
                <td className="px-4 py-2 font-mono text-xs">{r.action}</td>
                <td className="px-4 py-2 text-xs">
                  {r.entity}{" "}
                  {r.entityId ? `${r.entityId.slice(0, 8)}...` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} take={take} base="/admin/audit" />
    </>
  );
}
