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
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Affiliated centres
      </h1>
      <Banner ok={sp.ok} error={sp.error} />
      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Code</th>
              <th className="px-4 py-2">Institute</th>
              <th className="px-4 py-2">City</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Since</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-mono text-xs">{f.code}</td>
                <td className="px-4 py-2">
                  <Link
                    className="font-semibold text-navy-900 underline"
                    href={`/admin/franchises/${f.id}`}
                  >
                    {f.instituteName}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  {f.city}, {f.state}
                </td>
                <td className="px-4 py-2">
                  <StatusBadge status={f.status} />
                </td>
                <td className="px-4 py-2 text-xs">
                  {new Date(f.createdAt).toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} take={take} base="/admin/franchises" />
    </>
  );
}
