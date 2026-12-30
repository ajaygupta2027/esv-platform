import { db } from "@/lib/infra/db";

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function AdminReports() {
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);

  const [certs, txAgg, wallets, revoked, pending, floatAgg] = await Promise.all([
    db.certificate.findMany({ where: { kind: "STUDENT", issuedAt: { gte: since } }, select: { issuedAt: true, franchiseCode: true, courseSnapshot: true } }),
    db.walletTransaction.groupBy({ by: ["walletId", "type"], _sum: { amountPaise: true } }),
    db.wallet.findMany({ select: { id: true, franchiseId: true } }),
    db.certificate.count({ where: { status: "REVOKED" } }),
    db.franchise.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    db.wallet.aggregate({ _sum: { balancePaise: true } }),
  ]);

  const walletToFranchise = new Map(wallets.map((w) => [w.id, w.franchiseId]));
  const fr = await db.franchise.findMany({ where: { status: { in: ["APPROVED", "SUSPENDED"] } }, select: { id: true, code: true, instituteName: true } });
  const frName = new Map(fr.map((f) => [f.id, f.code ?? f.id]));

  // monthly certs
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

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">Reports</h1>
      <div className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-navy-900/10 bg-white p-4"><p className="font-display text-2xl font-bold">{certs.length}</p><p className="text-xs text-navy-700/70">certs (6 months)</p></div>
        <div className="rounded-xl border border-navy-900/10 bg-white p-4"><p className="font-display text-2xl font-bold">₹{((floatAgg._sum.balancePaise ?? 0) / 100).toLocaleString("en-IN")}</p><p className="text-xs text-navy-700/70">wallet float</p></div>
        <div className="rounded-xl border border-navy-900/10 bg-white p-4"><p className="font-display text-2xl font-bold">{pending}</p><p className="text-xs text-navy-700/70">pending applications</p></div>
        <div className="rounded-xl border border-navy-900/10 bg-white p-4"><p className="font-display text-2xl font-bold">{revoked}</p><p className="text-xs text-navy-700/70">revoked certs</p></div>
      </div>

      <h2 className="mt-8 font-semibold text-navy-900">Certificates per month</h2>
      <div className="mt-3 space-y-2 rounded-xl border border-navy-900/10 bg-white p-5">
        {[...byMonth.entries()].sort().map(([m, n]) => (
          <div key={m} className="flex items-center gap-3 text-sm">
            <span className="w-20 font-mono text-xs">{m}</span>
            <div className="h-4 rounded bg-gold-500" style={{ width: `${(n / maxMonth) * 60}%` }} />
            <span className="text-xs text-navy-700/70">{n}</span>
          </div>
        ))}
        {byMonth.size === 0 && <p className="text-sm text-navy-700/60">Abhi koi certificate issue nahi hua.</p>}
      </div>

      <h2 className="mt-8 font-semibold text-navy-900">Per centre (recharge vs consumption)</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr><th className="px-4 py-2">Centre</th><th className="px-4 py-2">Certs</th><th className="px-4 py-2 text-right">Recharged</th><th className="px-4 py-2 text-right">Consumed</th></tr>
          </thead>
          <tbody>
            {[...byFranchise.entries()].map(([code, r]) => (
              <tr key={code} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-mono text-xs">{code}</td>
                <td className="px-4 py-2">{r.certs}</td>
                <td className="px-4 py-2 text-right font-mono">₹{(r.recharged / 100).toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 text-right font-mono">₹{(r.spent / 100).toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {byFranchise.size === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-navy-700/60">Data nahi.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 font-semibold text-navy-900">Top courses</h2>
      <ul className="mt-3 space-y-1 rounded-xl border border-navy-900/10 bg-white p-5 text-sm">
        {topCourses.map(([title, n]) => <li key={title}>{title} — <b>{n}</b></li>)}
        {topCourses.length === 0 && <li className="text-navy-700/60">Data nahi.</li>}
      </ul>
    </>
  );
}