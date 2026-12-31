import Link from "next/link";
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
} from "lucide-react";
import { db } from "@/lib/infra/db";
import { StatusBadge } from "@/components/admin/bits";

export default async function AdminDashboard() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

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
  ] = await Promise.all([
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
    db.certificate.count({
      where: { kind: "STUDENT", issuedAt: { gte: thirtyDaysAgo } },
    }),
    db.walletTransaction.aggregate({
      where: { type: "CREDIT", createdAt: { gte: thirtyDaysAgo } },
      _sum: { amountPaise: true },
    }),
  ]);

  const cards = [
    {
      label: "Pending Applications",
      value: pending,
      href: "/admin/applications",
      icon: FileCheck2,
      accent: "from-blue-500 to-indigo-600",
    },
    {
      label: "Active Centres",
      value: approved,
      href: "/admin/franchises",
      icon: Building2,
      accent: "from-emerald-500 to-teal-600",
    },
    {
      label: "Suspended Centres",
      value: suspended,
      href: "/admin/franchises",
      icon: PauseCircle,
      accent: "from-rose-500 to-red-600",
    },
    {
      label: "Total Students",
      value: totalStudents,
      href: "/admin/reports",
      icon: Users,
      accent: "from-purple-500 to-fuchsia-600",
    },
    {
      label: "Certs (30d)",
      value: recentCerts,
      sublabel: `${totalCerts.toLocaleString("en-IN")} total issued`,
      href: "/admin/reports",
      icon: Award,
      accent: "from-amber-400 to-orange-500",
    },
    {
      label: "Revenue (30d)",
      value: `₹${((revenue30d._sum.amountPaise ?? 0) / 100).toLocaleString("en-IN")}`,
      href: "/admin/reports",
      icon: TrendingUp,
      accent: "from-sky-500 to-cyan-600",
    },
    {
      label: "Total Wallet Float",
      value: `₹${((walletAgg._sum.balancePaise ?? 0) / 100).toLocaleString("en-IN")}`,
      href: "/admin/franchises",
      icon: Wallet,
      accent: "from-slate-700 to-slate-900",
    },
    {
      label: "Active Courses",
      value: courses,
      sublabel: `${badges} cert badges active`,
      href: "/admin/courses",
      icon: BookOpen,
      accent: "from-violet-500 to-purple-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Gradient Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              HQ Command Center
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              EduSkillVision Admin Panel
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Applications review, franchise wallets, courses, certificates aur
              pricing ek hi jagah se manage karein.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/courses/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-105"
            >
              <Plus className="h-4 w-4" /> Naya Course
            </Link>
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <Settings className="h-4 w-4" /> Settings
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, sublabel, href, icon: Icon, accent }) => (
          <Link
            key={label}
            href={href}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-400/50 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/70"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {value}
                </p>
                {sublabel && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {sublabel}
                  </p>
                )}
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}
              >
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

      {/* Recent Applications */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-white/10">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Franchise Applications
          </h2>
          <Link
            href="/admin/applications"
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400"
          >
            View all →
          </Link>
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
                <tr
                  key={r.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-white/5"
                >
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {r.applicationNo}
                  </td>
                  <td className="px-6 py-3.5">
                    <Link
                      className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-amber-400"
                      href={`/admin/applications/${r.id}`}
                    >
                      {r.instituteName}
                    </Link>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                    {r.city}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Abhi koi franchise application nahi hai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
