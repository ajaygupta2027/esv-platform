import Link from "next/link";
import { Wallet, Award, IndianRupee, ArrowRight, CalendarCheck, AlertTriangle, Clock } from "lucide-react";
import { db } from "@/lib/infra/db";
import { auth } from "@/modules/auth/auth";
import { getWalletSummary } from "@/modules/wallet/service";
import { getPriceConfig } from "@/modules/settings/service";
import { AffiliationCertCard } from "@/components/partner/affiliation-cert-card";

export default async function PartnerDashboard() {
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
            status: true,
            renewalStatus: true,
            renewalDueAt: true,
            affiliationValidTo: true,
            affiliationCert: {
              select: { serial: true, verifyCode: true, pdfKey: true, issuedAt: true },
            },
            _count: { select: { certificates: true } },
          },
        },
      },
    })
    : null;

  const franchise = user?.franchise;
  const franchiseId = user?.franchiseId;

  const affCert =
    franchise?.affiliationCert ??
    (franchiseId
      ? await db.certificate.findFirst({
        where: { franchiseId, kind: "AFFILIATION", pdfKey: { not: null } },
        orderBy: { issuedAt: "desc" },
        select: { serial: true, verifyCode: true, pdfKey: true, issuedAt: true },
      })
      : null);

  const summary = franchiseId ? await getWalletSummary(franchiseId) : null;
  const price = await getPriceConfig();

  const rawCert = franchise?.affiliationCert as
    | { serial?: string | null; verifyCode?: string | null; pdfKey?: string | null; key?: string | null; issuedAt?: Date | string | null }
    | null
    | undefined;

  const totalCertRows = franchise?._count.certificates ?? 0;
  const issuedStudentCerts = Math.max(0, totalCertRows - (rawCert ? 1 : 0));

  // Renewal calculations
  const renewalDueAt = franchise?.renewalDueAt ?? franchise?.affiliationValidTo;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let effectiveStatus = franchise?.renewalStatus ?? "CURRENT";
  let daysRemaining: number | null = null;

  if (renewalDueAt) {
    daysRemaining = Math.ceil((renewalDueAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (daysRemaining < 0) effectiveStatus = "LAPSED";
    else if (daysRemaining <= 15) effectiveStatus = "GRACE";
    else if (daysRemaining <= 90) effectiveStatus = "DUE";
    else effectiveStatus = "CURRENT";
  }

  const statusConfig = {
    CURRENT: { color: "emerald", label: "Active", icon: CalendarCheck },
    DUE: { color: "amber", label: "Renewal Due", icon: Clock },
    GRACE: { color: "orange", label: "Grace Period", icon: AlertTriangle },
    LAPSED: { color: "rose", label: "Lapsed", icon: AlertTriangle },
  } as const;
  const currentStatus = statusConfig[effectiveStatus as keyof typeof statusConfig] ?? statusConfig.CURRENT;
  const StatusIcon = currentStatus.icon;

  const cards = [
    { label: "Wallet Balance", value: `₹${((summary?.wallet.balancePaise ?? 0) / 100).toLocaleString("en-IN")}`, meta: summary?.wallet.isFrozen ? "Frozen" : "Active", icon: Wallet, accent: "from-emerald-500 to-teal-600" },
    { label: "Per-Certificate Fee", value: `₹${((price?.valuePaise ?? 0) / 100).toLocaleString("en-IN")}`, meta: price ? `Effective ${new Date(price.effectiveFrom).toLocaleDateString("en-IN")}` : "Not configured", icon: IndianRupee, accent: "from-amber-400 to-orange-500" },
    { label: "Certificates Issued", value: issuedStudentCerts.toLocaleString("en-IN"), meta: "Student credentials issued", icon: Award, accent: "from-indigo-500 to-purple-600" },
  ];


  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Affiliated Centre</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{franchise?.instituteName ?? "Partner Dashboard"}</h1>
            <p className="mt-1 text-sm text-slate-300">Track your prepaid wallet balance, current certificate rate, and recharge orders.</p>
          </div>
          <Link href="/partner/wallet" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-md transition hover:brightness-105">
            Recharge Wallet <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {franchise?.status === "SUSPENDED" && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200">
          Your centre is currently suspended. Certificate issuance and wallet recharges are paused until support reactivates your account.
        </div>
      )}

      {/* Renewal Status Card */}
      {franchise && renewalDueAt && (
        <div className={`rounded-2xl border-2 p-6 ${effectiveStatus === "CURRENT" ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-950/20" :
          effectiveStatus === "DUE" ? "border-amber-200 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20" :
            effectiveStatus === "GRACE" ? "border-orange-200 bg-orange-50/50 dark:border-orange-500/30 dark:bg-orange-950/20" :
              "border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-950/20"
          }`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${effectiveStatus === "CURRENT" ? "from-emerald-500 to-teal-600" :
                effectiveStatus === "DUE" ? "from-amber-500 to-orange-600" :
                  effectiveStatus === "GRACE" ? "from-orange-500 to-red-600" :
                    "from-rose-500 to-red-700"
                } text-white shadow-md`}>
                <StatusIcon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Affiliation Renewal</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">{currentStatus.label}</p>
                {daysRemaining !== null && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {daysRemaining > 0
                      ? `${daysRemaining} days remaining (due ${renewalDueAt.toLocaleDateString("en-IN")})`
                      : `${Math.abs(daysRemaining)} days overdue (due ${renewalDueAt.toLocaleDateString("en-IN")})`}
                  </p>
                )}
              </div>
            </div>
            {(effectiveStatus !== "CURRENT" || (daysRemaining !== null && daysRemaining <= 90)) && (
              <Link href="/partner/renewal" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-md hover:brightness-105">
                {effectiveStatus === "CURRENT" ? "Pre-Renew" : "Renew Now"} <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, meta, icon: Icon, accent }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{meta}</p>
          </div>
        ))}
      </div>

      <AffiliationCertCard
        instituteName={franchise?.instituteName ?? "Affiliated Centre"}
        code={franchise?.code}
        serial={affCert?.serial}
        verifyCode={affCert?.verifyCode}
        pdfKey={affCert?.pdfKey}
        issuedAt={affCert?.issuedAt}
      />

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/partner/students/new" className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-700 shadow-xs hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          + New Student
        </Link>
        <Link href="/partner/certificates" className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-700 shadow-xs hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Issue Certificate
        </Link>
        <Link href="/partner/wallet/intimate" className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-700 shadow-xs hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Intimate Payment
        </Link>
      </div>
    </div>
  );
}