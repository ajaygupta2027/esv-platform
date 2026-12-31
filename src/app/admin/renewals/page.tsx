import Link from "next/link";
import { CheckCircle2, XCircle, Clock, ArrowLeft, AlertTriangle, CalendarX } from "lucide-react";
import { db } from "@/lib/infra/db";
import { Banner, TestBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { approveRenewalAction, rejectRenewalAction, createManualRenewalAction } from "@/modules/renewal/admin.actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string; tab?: string }> };

export default async function AdminRenewalsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tab = sp.tab ?? "due";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // ✅ Exclude test accounts
  const dueFranchises = await db.franchise.findMany({
    where: {
      status: "APPROVED",
      isTestAccount: false,
      renewalDueAt: { not: null },
    },
    select: {
      id: true, code: true, instituteName: true, ownerEmail: true, ownerPhone: true,
      renewalStatus: true, renewalDueAt: true, affiliationValidTo: true, isTestAccount: true,
      _count: { select: { certificates: true, students: true } },
    },
    orderBy: { renewalDueAt: "asc" },
  });

  const dueList = dueFranchises.map((f) => {
    const dueAt = f.renewalDueAt ?? f.affiliationValidTo;
    const days = dueAt ? Math.ceil((dueAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : null;
    let status = "CURRENT";
    if (days !== null) {
      if (days < 0) status = "LAPSED";
      else if (days <= 15) status = "GRACE";
      else if (days <= 90) status = "DUE";
    }
    return { ...f, daysRemaining: days, effectiveStatus: status };
  }).filter((f) => f.effectiveStatus !== "CURRENT" || (f.daysRemaining !== null && f.daysRemaining <= 90));

  const pendingInvoices = tab === "pending"
    ? await db.renewalInvoice.findMany({
        where: { status: "PENDING", franchise: { isTestAccount: false } },
        include: { franchise: { select: { id: true, code: true, instituteName: true, ownerEmail: true, isTestAccount: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const paidInvoices = tab === "paid"
    ? await db.renewalInvoice.findMany({
        where: { status: "PAID", franchise: { isTestAccount: false } },
        include: { franchise: { select: { id: true, code: true, instituteName: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      })
    : [];

  const historyInvoices = tab === "history"
    ? await db.renewalInvoice.findMany({
        where: { status: { in: ["EXPIRED", "CANCELLED"] }, franchise: { isTestAccount: false } },
        include: { franchise: { select: { id: true, code: true, instituteName: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      })
    : [];

  const counts = {
    due: dueList.length,
    pending: await db.renewalInvoice.count({ where: { status: "PENDING", franchise: { isTestAccount: false } } }),
    paid: await db.renewalInvoice.count({ where: { status: "PAID", franchise: { isTestAccount: false } } }),
    history: await db.renewalInvoice.count({ where: { status: { in: ["EXPIRED", "CANCELLED"] }, franchise: { isTestAccount: false } } }),
  };

  const tabs = [
    { id: "due", label: "Due for Renewal", count: counts.due, icon: AlertTriangle, color: "amber" },
    { id: "pending", label: "Pending Invoices", count: counts.pending, icon: Clock, color: "blue" },
    { id: "paid", label: "Paid", count: counts.paid, icon: CheckCircle2, color: "emerald" },
    { id: "history", label: "History", count: counts.history, icon: CalendarX, color: "slate" },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Renewal Management</h1>
        <p className="text-xs text-slate-300">Franchise affiliations track karein — due dates, pending invoices, history</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <Link key={t.id} href={`/admin/renewals?tab=${t.id}`} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? `bg-${t.color}-600 text-white`
                : "border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}>
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                tab === t.id ? "bg-white/20" : "bg-slate-200 dark:bg-slate-700"
              }`}>{t.count}</span>
            </Link>
          );
        })}
      </div>

      {/* Tab: Due Franchises */}
      {tab === "due" && (
        <div className="space-y-3">
          {dueList.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Sab franchises ki affiliation abhi active hai. 90 days ke andar koi renewal due nahi.</p>
            </div>
          ) : (
            dueList.map((f) => (
              <div key={f.id} className={`rounded-2xl border-2 p-5 ${
                f.effectiveStatus === "LAPSED" ? "border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-950/20" :
                f.effectiveStatus === "GRACE" ? "border-orange-200 bg-orange-50/50 dark:border-orange-500/30 dark:bg-orange-950/20" :
                "border-amber-200 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20"
              }`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 dark:text-white">{f.instituteName}</h3>
                      {f.isTestAccount && <TestBadge />}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        f.effectiveStatus === "LAPSED" ? "bg-rose-600 text-white" :
                        f.effectiveStatus === "GRACE" ? "bg-orange-600 text-white" :
                        "bg-amber-600 text-white"
                      }`}>{f.effectiveStatus}</span>
                    </div>
                    <p className="font-mono text-xs text-slate-500">{f.code} · {f.ownerEmail} · {f.ownerPhone}</p>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
                      <div><span className="text-slate-500">Due Date:</span> <span className="font-semibold">{f.renewalDueAt?.toLocaleDateString("en-IN")}</span></div>
                      <div><span className="text-slate-500">Days:</span> <span className={`font-bold ${
                        (f.daysRemaining ?? 0) < 0 ? "text-rose-600" :
                        (f.daysRemaining ?? 0) <= 15 ? "text-orange-600" : "text-amber-600"
                      }`}>{f.daysRemaining !== null ? `${f.daysRemaining}d` : "—"}</span></div>
                      <div><span className="text-slate-500">Students:</span> {f._count.students}</div>
                      <div><span className="text-slate-500">Certs:</span> {f._count.certificates}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <ConfirmForm message={`${f.instituteName} ke liye manual renewal invoice create karein?`} action={createManualRenewalAction}>
                      <input type="hidden" name="franchiseId" value={f.id} />
                      <button className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500">
                        <Clock className="h-3.5 w-3.5" /> Create Renewal Invoice
                      </button>
                    </ConfirmForm>
                    <Link href={`/admin/franchises/${f.id}`} className="text-xs text-slate-600 underline dark:text-slate-400">View Franchise</Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Pending Invoices */}
      {tab === "pending" && (
        <div className="space-y-3">
          {pendingInvoices.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm text-slate-600 dark:text-slate-400">Koi pending renewal invoice nahi.</p>
            </div>
          ) : (
            pendingInvoices.map((inv) => (
              <div key={inv.id} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-500/30 dark:bg-amber-950/20">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{inv.franchise.instituteName}</p>
                      {inv.franchise.isTestAccount && <TestBadge />}
                    </div>
                    <p className="font-mono text-xs text-slate-500">{inv.franchise.code} · {inv.franchise.ownerEmail}</p>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
                      <div><span className="text-slate-500">Amount:</span> <span className="font-mono font-bold">₹{(inv.amountPaise / 100).toFixed(2)}</span></div>
                      <div><span className="text-slate-500">Method:</span> {inv.paymentMethod}</div>
                      <div><span className="text-slate-500">UTR:</span> <span className="font-mono">{inv.paymentId}</span></div>
                      <div><span className="text-slate-500">Valid:</span> {new Date(inv.validFrom).toLocaleDateString("en-IN")} → {new Date(inv.validUntil).toLocaleDateString("en-IN")}</div>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">Submitted: {new Date(inv.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                  <div className="flex gap-2">
                    <ConfirmForm message={`₹${(inv.amountPaise / 100).toLocaleString("en-IN")} renewal approve karein?`} action={approveRenewalAction}>
                      <input type="hidden" name="invoiceId" value={inv.id} />
                      <button className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    </ConfirmForm>
                    <ConfirmForm message="Reason ke saath reject karein?" action={rejectRenewalAction}>
                      <input type="hidden" name="invoiceId" value={inv.id} />
                      <input type="hidden" name="reason" value="Admin rejection" />
                      <button className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500">
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </ConfirmForm>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Paid */}
      {tab === "paid" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr><th className="px-3 py-2">Franchise</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Method</th><th className="px-3 py-2">Valid Until</th><th className="px-3 py-2">Approved</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paidInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2"><p className="font-semibold">{inv.franchise.instituteName}</p><p className="font-mono text-xs text-slate-500">{inv.franchise.code}</p></td>
                  <td className="px-3 py-2 font-mono">₹{(inv.amountPaise / 100).toFixed(2)}</td>
                  <td className="px-3 py-2">{inv.paymentMethod}</td>
                  <td className="px-3 py-2 text-xs">{new Date(inv.validUntil).toLocaleDateString("en-IN")}</td>
                  <td className="px-3 py-2 text-xs">{inv.approvedAt ? new Date(inv.approvedAt).toLocaleDateString("en-IN") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: History */}
      {tab === "history" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr><th className="px-3 py-2">Franchise</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Created</th><th className="px-3 py-2">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {historyInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2"><p className="font-semibold">{inv.franchise.instituteName}</p><p className="font-mono text-xs text-slate-500">{inv.franchise.code}</p></td>
                  <td className="px-3 py-2 font-mono">₹{(inv.amountPaise / 100).toFixed(2)}</td>
                  <td className="px-3 py-2 text-xs">{new Date(inv.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      inv.status === "EXPIRED" ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" :
                      "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                    }`}>{inv.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}