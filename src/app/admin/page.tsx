import Link from "next/link";
import { Prisma } from "@prisma/client";
import {
  FileCheck2,
  Building2,
  PauseCircle,
  BookOpen,
  Award,
  Wallet,
  Users,
  TrendingUp,
  ArrowUpRight,
  Plus,
  Settings,
  IndianRupee,
  Clock,
  CreditCard,
  CalendarX,
  AlertTriangle,
} from "lucide-react";
import { db } from "@/lib/infra/db";
import { StatusBadge } from "@/components/admin/bits";
import { isTestModeEnabled } from "@/lib/infra/test-node";

const ALERT_STYLES = {
  amber: {
    card: "border-amber-200 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20",
    label: "text-amber-700 dark:text-amber-300",
    value: "text-amber-900 dark:text-amber-100",
    note: "text-amber-700 dark:text-amber-300",
    icon: "from-amber-500 to-amber-700",
  },
  blue: {
    card: "border-blue-200 bg-blue-50/50 dark:border-blue-500/30 dark:bg-blue-950/20",
    label: "text-blue-700 dark:text-blue-300",
    value: "text-blue-900 dark:text-blue-100",
    note: "text-blue-700 dark:text-blue-300",
    icon: "from-blue-500 to-blue-700",
  },
} as const;

export default async function AdminDashboard() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const testModeOn = await isTestModeEnabled();

  const [
    pending,
    approved,
    suspended,
    courses,
    badges,
    walletAgg,
    recent,
    totalStudents,
    totalCerts,
    recentCerts,
    revenue30d,
    dueFranchises,
    pendingRenewalInvoices,
    paidRenewalInvoices30d,
    _franchiseFeeRevenue30d,
    certificateRevenue30d,
    totalFranchiseFees,
    recentTransactions,
    lapsedFranchises,
  ] = await Promise.all([
    db.franchise.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    db.franchise.count({ where: { status: "APPROVED" } }),
    db.franchise.count({ where: { status: "SUSPENDED" } }),
    db.course.count({ where: { active: true } }),
    db.accreditation.count({ where: { showOnCert: true } }),
    db.wallet.aggregate({ _sum: { balancePaise: true } }),
    db.franchise.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        applicationNo: true,
        instituteName: true,
        city: true,
        status: true,
        createdAt: true,
      },
    }),
    db.student.count(),
    db.certificate.count({ where: { kind: "STUDENT" } }),
    db.certificate.count({ where: { kind: "STUDENT", issuedAt: { gte: thirtyDaysAgo } } }),
    db.walletTransaction.aggregate({
      where: { type: "CREDIT", createdAt: { gte: thirtyDaysAgo } },
      _sum: { amountPaise: true },
    }),
    db.franchise.count({
      where: {
        status: "APPROVED",
        renewalDueAt: { not: null, lte: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000) },
        renewalStatus: { in: ["CURRENT", "DUE", "GRACE"] },
      },
    }),
    db.renewalInvoice.count({ where: { status: "PENDING" } }),
    db.renewalInvoice.count({ where: { status: "PAID", createdAt: { gte: thirtyDaysAgo } } }),
    db.payment.aggregate({
      where: {
        status: "CAPTURED",
        createdAt: { gte: thirtyDaysAgo },
        provider: "MANUAL",
        OR: [{ webhookRaw: { equals: Prisma.JsonNull } }, { webhookRaw: { equals: Prisma.DbNull } }],
      },
      _sum: { amountPaise: true },
    }),
    db.walletTransaction.aggregate({
      where: { type: "DEBIT", refType: "CERTIFICATE", createdAt: { gte: thirtyDaysAgo } },
      _sum: { amountPaise: true },
    }),
    db.payment.aggregate({
      where: { status: "CAPTURED", provider: "MANUAL" },
      _sum: { amountPaise: true },
    }),
    db.walletTransaction.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { wallet: { include: { franchise: { select: { code: true, instituteName: true } } } } },
    }),
    db.franchise.count({ where: { status: "APPROVED", renewalStatus: "LAPSED" } }),
  ]);

  const totalRevenue30d = revenue30d._sum.amountPaise ?? 0;
  const certificateRevenueValue = Math.abs(certificateRevenue30d._sum.amountPaise ?? 0);

  const kpis = [
    { label: "Pending Applications", value: pending, href: "/admin/applications", icon: FileCheck2, accent: "from-blue-500 to-indigo-600" },
    { label: "Active Centres", value: approved, href: "/admin/franchises", icon: Building2, accent: "from-emerald-500 to-teal-600" },
    { label: "Suspended", value: suspended, href: "/admin/franchises", icon: PauseCircle, accent: "from-rose-500 to-red-600" },
    { label: "Total Students", value: totalStudents, href: "/admin/reports", icon: Users, accent: "from-purple-500 to-fuchsia-600" },
    { label: "Certs (30d)", value: recentCerts, sublabel: `${totalCerts.toLocaleString("en-IN")} total`, href: "/admin/reports", icon: Award, accent: "from-amber-400 to-orange-500" },
    { label: "Revenue (30d)", value: `₹${(totalRevenue30d / 100).toLocaleString("en-IN")}`, href: "/admin/reports", icon: TrendingUp, accent: "from-sky-500 to-cyan-600" },
    { label: "Wallet Float", value: `₹${((walletAgg._sum.balancePaise ?? 0) / 100).toLocaleString("en-IN")}`, href: "/admin/franchises", icon: Wallet, accent: "from-slate-700 to-slate-900" },
    { label: "Active Courses", value: courses, sublabel: `${badges} badges`, href: "/admin/courses", icon: BookOpen, accent: "from-violet-500 to-purple-600" },
  ];

  const financialCards = [
    {
      label: "Franchise Fee Income",
      value: `₹${((totalFranchiseFees._sum.amountPaise ?? 0) / 100).toLocaleString("en-IN")}`,
      icon: IndianRupee,
      accent: "from-emerald-500 to-green-600",
      note: "Lifetime",
    },
    {
      label: "Course Enrollment Revenue (30d)",
      value: `₹${(certificateRevenueValue / 100).toLocaleString("en-IN")}`,
      icon: CreditCard,
      accent: "from-amber-500 to-orange-600",
      note: "Wallet debits from course fees",
    },
    {
      label: "Renewals Paid (30d)",
      value: paidRenewalInvoices30d,
      icon: CalendarX,
      accent: "from-indigo-500 to-purple-600",
      note: "Invoices cleared",
    },
    {
      label: "Lapsed Centres",
      value: lapsedFranchises,
      icon: AlertTriangle,
      accent: "from-rose-500 to-red-600",
      note: "Action required",
    },
  ];

  const alertCards = [
    { label: "Due for Renewal (90d)", value: dueFranchises, href: "/admin/renewals?tab=due", icon: Clock, color: "amber" as const, note: "Upcoming renewals" },
    { label: "Pending Invoices", value: pendingRenewalInvoices, href: "/admin/renewals?tab=pending", icon: FileCheck2, color: "blue" as const, note: "Awaiting approval" },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">HQ Command Center</p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">EduSkillVision Admin Panel</h1>
            <p className="mt-1 text-sm text-slate-300">Applications, wallets, courses, certificates aur pricing — ek jagah se manage karein.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/admin/courses/new" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md hover:brightness-105">
              <Plus className="h-4 w-4" /> Naya Course
            </Link>
            <Link href="/admin/settings" className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/20">
              <Settings className="h-4 w-4" /> Settings
            </Link>
          </div>
        </div>
      </div>

      {testModeOn && (
        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 dark:border-amber-500/50 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                ⚠️ TEST MODE ACTIVE
              </p>
              <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                Saari financial transactions virtual hain. Razorpay calls skip ho rahi hain.
                Reports me test data exclude hai.
              </p>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                <b>Test Credentials:</b> Admin: test@eduskillvision.com | Franchise: testfranchise@demo.com
              </p>
            </div>
            <Link
              href="/admin/settings"
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
            >
              Disable Test Mode
            </Link>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sublabel, href, icon: Icon, accent }) => (
          <Link key={label} href={href} className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-400/50 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/70">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
                {sublabel && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{sublabel}</p>}
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1 text-xs font-medium text-slate-500 transition group-hover:text-amber-600 dark:text-slate-400 dark:group-hover:text-amber-400">
              <span>View details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}
      </div>

      {/* Financial Overview */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <IndianRupee className="h-4 w-4 text-emerald-600" /> Financial Overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {financialCards.map(({ label, value, icon: Icon, accent, note }) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{note}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Alerts */}
      <div className="grid gap-4 sm:grid-cols-2">
        {alertCards.map(({ label, value, href, icon: Icon, color, note }) => {
          const s = ALERT_STYLES[color];
          return (
            <Link key={label} href={href} className={`rounded-2xl border-2 p-5 transition hover:-translate-y-0.5 ${s.card}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs font-semibold uppercase tracking-wider ${s.label}`}>{label}</p>
                  <p className={`mt-1 font-display text-3xl font-bold ${s.value}`}>{value}</p>
                  <p className={`mt-1 text-xs ${s.note}`}>{note}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${s.icon} text-white shadow-md`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Applications */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-white/10">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Recent Franchise Applications</h2>
          <Link href="/admin/applications" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Application</th>
                <th className="px-6 py-3">Institute</th>
                <th className="px-6 py-3">City</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {recent.map((r) => (
                <tr key={r.id} className="transition hover:bg-slate-50/80 dark:hover:bg-white/5">
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">{r.applicationNo}</td>
                  <td className="px-6 py-3.5">
                    <Link className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-amber-400" href={`/admin/applications/${r.id}`}>
                      {r.instituteName}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">{r.city}</td>
                  <td className="px-6 py-3.5"><StatusBadge status={r.status} /></td>
                  <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">{new Date(r.createdAt).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Abhi koi franchise application nahi hai.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-white/10">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Recent Wallet Transactions</h2>
          <Link href="/admin/franchises" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Centre</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Ref</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {recentTransactions.map((t) => (
                <tr key={t.id} className="transition hover:bg-slate-50/80 dark:hover:bg-white/5">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{t.wallet.franchise.instituteName}</p>
                    <p className="font-mono text-xs text-slate-500">{t.wallet.franchise.code}</p>
                  </td>
                  <td className="px-6 py-3.5">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.type === "CREDIT" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                        t.type === "DEBIT" ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300" :
                          "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                      }`}>{t.type}</span>
                    <span className="ml-1 text-xs text-slate-500">· {t.refType}</span>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">{t.refId.slice(0, 14)}…</td>
                  <td className={`px-6 py-3.5 text-right font-mono text-xs font-semibold ${t.type === "CREDIT" ? "text-emerald-600 dark:text-emerald-400" :
                      t.type === "DEBIT" ? "text-rose-600 dark:text-rose-400" :
                        "text-amber-600 dark:text-amber-400"
                    }`}>
                    {t.type === "CREDIT" ? "+" : "-"}₹{(t.amountPaise / 100).toFixed(2)}
                  </td>
                  <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">{new Date(t.createdAt).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {recentTransactions.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">No recent transactions.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
