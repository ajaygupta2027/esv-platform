import Link from "next/link";
import { db } from "@/lib/infra/db";
import { StatusBadge } from "@/components/admin/bits";

export default async function AdminDashboard() {
  const [pending, approved, suspended, courses, badges, walletAgg, recent] =
    await Promise.all([
      db.franchise.count({
        where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
      }),
      db.franchise.count({ where: { status: "APPROVED" } }),
      db.franchise.count({ where: { status: "SUSPENDED" } }),
      db.course.count({ where: { active: true } }),
      db.accreditation.count({ where: { showOnCert: true } }),
      db.wallet.aggregate({ _sum: { balancePaise: true } }),
      db.franchise.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          applicationNo: true,
          instituteName: true,
          city: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

  const cards = [
    ["Pending applications", pending, "/admin/applications"],
    ["Active centres", approved, "/admin/franchises"],
    ["Suspended", suspended, "/admin/franchises"],
    ["Active courses", courses, "/admin/courses"],
    ["Cert badges", badges, "/admin/accreditations"],
    [
      "Wallet float (₹)",
      ((walletAgg._sum.balancePaise ?? 0) / 100).toLocaleString("en-IN"),
      "/admin/franchises",
    ],
  ] as const;

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Dashboard
      </h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map(([label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="rounded-xl border border-navy-900/10 bg-white p-4 hover:shadow-md"
          >
            <p className="font-display text-2xl font-bold text-navy-900">
              {value}
            </p>
            <p className="mt-1 text-xs text-navy-700/70">{label}</p>
          </Link>
        ))}
      </div>

      <h2 className="mt-10 font-display text-lg font-bold text-navy-900">
        Nayi applications
      </h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Application</th>
              <th className="px-4 py-2">Institute</th>
              <th className="px-4 py-2">City</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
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
                <td className="px-4 py-2">{r.city}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
