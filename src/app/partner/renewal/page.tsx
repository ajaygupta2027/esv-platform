import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, AlertTriangle, CalendarX } from "lucide-react";
import { db } from "@/lib/infra/db";
import { auth } from "@/modules/auth/auth";
import { RenewalForm } from "@/components/partner/renewal-form";

export default async function PartnerRenewalPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: {
          franchiseId: true,
          franchise: {
            select: {
              id: true,
              code: true,
              instituteName: true,
              renewalStatus: true,
              renewalDueAt: true,
              affiliationValidTo: true,
            },
          },
        },
      })
    : null;

  const franchise = user?.franchise;

  // ✅ REAL-TIME DATE CALCULATION (DB status ke upar depend nahi karte)
  const renewalDueAt = franchise?.renewalDueAt ?? franchise?.affiliationValidTo;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let effectiveStatus = franchise?.renewalStatus ?? "CURRENT";
  let daysRemaining: number | null = null;

  if (renewalDueAt) {
    daysRemaining = Math.ceil((renewalDueAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    // Date-based status override
    if (daysRemaining < 0) {
      effectiveStatus = "LAPSED";
    } else if (daysRemaining <= 15) {
      effectiveStatus = "GRACE";
    } else if (daysRemaining <= 90) {
      effectiveStatus = "DUE";
    } else {
      effectiveStatus = "CURRENT";
    }
  }

  const renewalFeeSetting = await db.appSetting.findUnique({ where: { key: "AFFILIATION_RENEWAL_FEE" } });
  const renewalFee = renewalFeeSetting ? Number(renewalFeeSetting.value) / 100 : 999;
  const validityDays = Number((await db.appSetting.findUnique({ where: { key: "AFFILIATION_VALIDITY_DAYS" } }))?.value ?? 365);

  const pendingInvoice = franchise?.id
    ? await db.renewalInvoice.findFirst({
        where: { franchiseId: franchise.id, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      })
    : null;

  const history = franchise?.id
    ? await db.renewalInvoice.findMany({
        where: { franchiseId: franchise.id, status: { in: ["PAID", "EXPIRED", "CANCELLED"] } },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : [];

  const statusConfig = {
    CURRENT: { color: "emerald", label: "Active", icon: CheckCircle2 },
    DUE: { color: "amber", label: "Renewal Due Soon", icon: Clock },
    GRACE: { color: "orange", label: "Grace Period", icon: AlertTriangle },
    LAPSED: { color: "rose", label: "Expired", icon: CalendarX },
  } as const;

  const currentStatus = statusConfig[effectiveStatus as keyof typeof statusConfig] ?? statusConfig.CURRENT;
  const StatusIcon = currentStatus.icon;

  // Renewal form dikhana hai ya nahi?
  const showRenewalForm =
    effectiveStatus !== "CURRENT" && !pendingInvoice;
  const showPreRenewal =
    effectiveStatus === "CURRENT" && daysRemaining !== null && daysRemaining <= 90 && !pendingInvoice;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href="/partner" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Affiliation Renewal</h1>
        <p className="text-xs text-slate-300">{franchise?.instituteName} ({franchise?.code})</p>
      </div>

      {/* Status Card — REAL-TIME */}
      <div className={`rounded-2xl border-2 p-6 ${
        effectiveStatus === "CURRENT" ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-950/20" :
        effectiveStatus === "DUE" ? "border-amber-200 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20" :
        effectiveStatus === "GRACE" ? "border-orange-200 bg-orange-50/50 dark:border-orange-500/30 dark:bg-orange-950/20" :
        "border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-950/20"
      }`}>
        <div className="flex items-start gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${
            effectiveStatus === "CURRENT" ? "from-emerald-500 to-teal-600" :
            effectiveStatus === "DUE" ? "from-amber-500 to-orange-600" :
            effectiveStatus === "GRACE" ? "from-orange-500 to-red-600" :
            "from-rose-500 to-red-700"
          } text-white`}>
            <StatusIcon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Current Status</p>
            <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">{currentStatus.label}</p>
            {renewalDueAt && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Valid until: {renewalDueAt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                {daysRemaining !== null && (
                  <span className={`ml-2 font-semibold ${
                    daysRemaining < 0 ? "text-rose-600" :
                    daysRemaining <= 15 ? "text-orange-600" :
                    daysRemaining <= 90 ? "text-amber-600" :
                    "text-emerald-600"
                  }`}>
                    ({daysRemaining > 0 ? `${daysRemaining} days remaining` : `${Math.abs(daysRemaining)} days overdue`})
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Renewal Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Renewal Details</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <dt className="text-xs text-slate-600 dark:text-slate-400">Renewal Fee</dt>
            <dd className="mt-1 font-display text-2xl font-bold text-amber-600 dark:text-amber-400">₹{renewalFee.toLocaleString("en-IN")}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <dt className="text-xs text-slate-600 dark:text-slate-400">Validity Extension</dt>
            <dd className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{validityDays} days</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <dt className="text-xs text-slate-600 dark:text-slate-400">New Valid Until</dt>
            <dd className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              {renewalDueAt
                ? new Date(renewalDueAt.getTime() + validityDays * 24 * 60 * 60 * 1000).toLocaleDateString("en-IN")
                : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Pending Invoice Warning */}
      {pendingInvoice && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-500/30 dark:bg-amber-950/20">
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-900 dark:text-amber-200">
            <Clock className="h-4 w-4" /> Pending Renewal Invoice
          </h2>
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
            Aapne ₹{(pendingInvoice.amountPaise / 100).toLocaleString("en-IN")} ka renewal submit kiya hai ({new Date(pendingInvoice.createdAt).toLocaleDateString("en-IN")}).
            Admin approval ka wait karein.
          </p>
        </div>
      )}

      {/* Renewal Form — DUE/GRACE/LAPSED hone par */}
      {showRenewalForm && franchise && (
        <RenewalForm
          franchiseId={franchise.id}
          amountPaise={Math.round(renewalFee * 100)}
          validFrom={new Date()}
          validDays={validityDays}
        />
      )}

      {/* Pre-Renewal — CURRENT but 90 days ke andar */}
      {showPreRenewal && franchise && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-500/30 dark:bg-amber-950/20">
          <div className="flex items-start gap-3">
            <Clock className="h-8 w-8 text-amber-600" />
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 dark:text-amber-200">Early Renewal Available</h3>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                Aapki affiliation {daysRemaining} days me expire ho rahi hai. Aap abhi renewal kar sakte hain taaki service me koi interruption na aaye.
              </p>
              <div className="mt-4">
                <RenewalForm
                  franchiseId={franchise.id}
                  amountPaise={Math.round(renewalFee * 100)}
                  validFrom={renewalDueAt ?? new Date()}
                  validDays={validityDays}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fully Current — no action needed */}
      {effectiveStatus === "CURRENT" && daysRemaining !== null && daysRemaining > 90 && !pendingInvoice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-500/30 dark:bg-emerald-950/20">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-2 font-semibold text-emerald-900 dark:text-emerald-200">Aapki affiliation abhi active hai</p>
          <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
            {daysRemaining} days remaining. Renewal {Math.max(0, daysRemaining - 90)} days baad available hoga.
          </p>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Renewal History</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Method</th><th className="px-3 py-2">Valid Until</th><th className="px-3 py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-3 py-2 text-xs">{new Date(inv.createdAt).toLocaleDateString("en-IN")}</td>
                    <td className="px-3 py-2 font-mono">₹{(inv.amountPaise / 100).toFixed(2)}</td>
                    <td className="px-3 py-2">{inv.paymentMethod ?? "—"}</td>
                    <td className="px-3 py-2 text-xs">{new Date(inv.validUntil).toLocaleDateString("en-IN")}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        inv.status === "PAID" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                        inv.status === "EXPIRED" ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" :
                        "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                      }`}>{inv.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}