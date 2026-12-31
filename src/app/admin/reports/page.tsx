import { db } from "@/lib/infra/db";
import { NOT_TEST } from "@/lib/infra/test-node";
import { AlertTriangle } from "lucide-react";

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function AdminReports() {
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);

  // ✅ All queries exclude test accounts
  const [certs, txAgg, wallets, revoked, pending, floatAgg, totalRevenue30d, courseRevenue30d] = await Promise.all([
    db.certificate.findMany({
      where: {
        kind: "STUDENT",
        issuedAt: { gte: since },
        franchise: { isTestAccount: false },
      },
      select: { issuedAt: true, franchiseCode: true, courseSnapshot: true },
    }),
    db.walletTransaction.groupBy({
      by: ["walletId", "type"],
      where: { wallet: { franchise: { isTestAccount: false } } },
      _sum: { amountPaise: true },
    }),
    db.wallet.findMany({
      where: { franchise: { isTestAccount: false } },
      select: { id: true, franchiseId: true },
    }),
    db.certificate.count({
      where: { status: "REVOKED", franchise: { isTestAccount: false } },
    }),
    db.franchise.count({
      where: {
        status: { in: ["SUBMITTED", "UNDER_REVIEW"] },
        isTestAccount: false,
      },
    }),
    db.wallet.aggregate({
      where: { franchise: { isTestAccount: false } },
      _sum: { balancePaise: true },
    }),
    db.walletTransaction.aggregate({
      where: {
        type: "CREDIT",
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        wallet: { franchise: { isTestAccount: false } },
      },
      _sum: { amountPaise: true },
    }),
    db.walletTransaction.aggregate({
      where: {
        type: "DEBIT",
        refType: "COURSE_FEE",
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        wallet: { franchise: { isTestAccount: false } },
      },
      _sum: { amountPaise: true },
    }),
  ]);

  const walletToFranchise = new Map(wallets.map((w) => [w.id, w.franchiseId]));
  const fr = await db.franchise.findMany({
    where: { status: { in: ["APPROVED", "SUSPENDED"] }, isTestAccount: false },
    select: { id: true, code: true, instituteName: true },
  });
  const frName = new Map(fr.map((f) => [f.id, f.code ?? f.id]));

  // Monthly certs
  const byMonth = new Map<string, number>();
  const byFranchise = new Map<string, { certs: number; spent: number; recharged: number }>();
  const byCourse = new Map<string, number>();

  for (const c of certs) {
    const m = monthKey(c.issuedAt);
    byMonth.set(m, (byMonth.get(m) ?? 0) + 1);
    const row = byFranchise.get(c.franchiseCode) ?? { certs: 0, spent: 0, recharged: 0 };
    row.certs += 1;
    byFranchise.set(c.franchiseCode, row);
    const title = (c.courseSnapshot as { title?: string }).title ?? "—";
    byCourse.set(title, (byCourse.get(title) ?? 0) + 1);
  }

  for (const t of txAgg) {
    const frId = walletToFranchise.get(t.walletId);
    if (!frId) continue;
    const code = frName.get(frId) ?? frId;
    const row = byFranchise.get(code) ?? { certs: 0, spent: 0, recharged: 0 };
    if (t.type === "DEBIT" || t.type === "REVERSAL") row.spent += t._sum.amountPaise ?? 0;
    if (t.type === "CREDIT") row.recharged += t._sum.amountPaise ?? 0;
    byFranchise.set(code, row);
  }

  const maxMonth = Math.max(1, ...byMonth.values());
  const topCourses = [...byCourse.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const rs = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Analytics & Insights</p>
        <h1 className="mt-1 text-2xl font-bold">Reports</h1>
        <p className="mt-1 text-sm text-slate-300">
          Real-time business metrics — test accounts ka data automatically exclude hai
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Certificates (6 months)</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{certs.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Wallet Float</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600 dark:text-amber-400">
            {rs(floatAgg._sum.balancePaise ?? 0)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Pending Applications</p>
          <p className="mt-1 font-display text-2xl font-bold text-blue-600 dark:text-blue-400">{pending}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Revoked Certs</p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-600 dark:text-rose-400">{revoked}</p>
        </div>
      </div>

      {/* Revenue Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-950/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Revenue (30 days)</p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-900 dark:text-emerald-100">
            {rs(totalRevenue30d._sum.amountPaise ?? 0)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">All wallet credits</p>
        </div>
        <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-950/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">Course Fee Revenue (30 days)</p>
          <p className="mt-2 font-display text-3xl font-bold text-amber-900 dark:text-amber-100">
            {rs(Math.abs(courseRevenue30d._sum.amountPaise ?? 0))}
          </p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">From certificate issuances</p>
        </div>
      </div>

      {/* Certificates per Month */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Certificates Issued per Month</h2>
        <div className="mt-4 space-y-2">
          {[...byMonth.entries()].sort().map(([m, n]) => (
            <div key={m} className="flex items-center gap-3 text-sm">
              <span className="w-20 font-mono text-xs text-slate-600 dark:text-slate-400">{m}</span>
              <div className="h-4 rounded bg-gradient-to-r from-amber-500 to-orange-500" style={{ width: `${(n / maxMonth) * 60}%` }} />
              <span className="text-xs font-semibold text-slate-900 dark:text-white">{n}</span>
            </div>
          ))}
          {byMonth.size === 0 && <p className="py-4 text-center text-sm text-slate-500">Abhi koi certificate issue nahi hua.</p>}
        </div>
      </section>

      {/* Per Centre */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Per Centre (Recharge vs Consumption)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2">Centre</th>
                <th className="px-4 py-2 text-right">Certs</th>
                <th className="px-4 py-2 text-right">Recharged</th>
                <th className="px-4 py-2 text-right">Consumed</th>
                <th className="px-4 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...byFranchise.entries()].map(([code, r]) => {
                const balance = r.recharged - r.spent;
                return (
                  <tr key={code} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-white">{code}</td>
                    <td className="px-4 py-2 text-right font-mono">{r.certs}</td>
                    <td className="px-4 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400">{rs(r.recharged)}</td>
                    <td className="px-4 py-2 text-right font-mono text-rose-600 dark:text-rose-400">{rs(r.spent)}</td>
                    <td className={`px-4 py-2 text-right font-mono font-bold ${balance >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {rs(balance)}
                    </td>
                  </tr>
                );
              })}
              {byFranchise.size === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">Data nahi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top Courses */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Top Courses (by enrollments)</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topCourses.map(([title, n], idx) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">#{idx + 1}</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  {n} students
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
            </div>
          ))}
          {topCourses.length === 0 && <p className="col-span-full py-4 text-center text-sm text-slate-500">Data nahi.</p>}
        </div>
      </section>
    </div>
  );
}