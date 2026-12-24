// src/app/admin/accreditations/page.tsx
import Link from "next/link";
import { listAccreditations } from "@/modules/accreditation/service";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminAccreditations({ searchParams }: Props) {
  const sp = await searchParams;
  const items = await listAccreditations();

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          Accreditations
        </h1>
        <Link
          href="/admin/accreditations/new"
          className="rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
        >
          + Nayi accreditation
        </Link>
      </div>
      <Banner ok={sp.ok} error={sp.error} />
      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Cert No.</th>
              <th className="px-4 py-2">Order</th>
              <th className="px-4 py-2">On Cert</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-semibold text-navy-900">
                  {a.name}
                </td>
                <td className="px-4 py-2">{a.certNo ?? "-"}</td>
                <td className="px-4 py-2">{a.order}</td>
                <td className="px-4 py-2">{a.showOnCert ? "Yes" : "-"}</td>
                <td className="px-4 py-2">
                  <Link
                    className="text-xs underline"
                    href={`/admin/accreditations/${a.id}/edit`}
                  >
                    edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
