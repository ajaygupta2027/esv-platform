"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  Users,
  Award,
  Bell,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  Settings,
  Wallet2Icon,
  IndianRupeeIcon,
  Plus,
} from "lucide-react";
import { signOutAction } from "@/modules/auth/actions";
import { ThemeToggle } from "@/components/admin/theme-provider";

const NAV_ITEMS = [
  { href: "/partner", label: "Dashboard", icon: LayoutDashboard },
  { href: "/partner/wallet", label: "Wallet & Recharge", icon: Wallet },
  { href: "/partner/students", label: "Students", icon: Users },
  { href: "/partner/certificates", label: "Certificates", icon: Award },
  { href: "/partner/renewal", label: "Renewal", icon: IndianRupeeIcon },
  { href: "/partner/notifications", label: "Notifications", icon: Bell },
  { href: "/partner/settings/add-category", label: "Add Category", icon: Plus },
  { href: "/partner/settings", label: "Settings", icon: Settings },
] as const;

type Props = {
  name?: string | null;
  code?: string | null;
  unreadNotifications?: number;
  children: React.ReactNode;
};

export function PartnerShell({
  name,
  code,
  unreadNotifications = 0,
  children,
}: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/partner" ? pathname === "/partner" : pathname.startsWith(href);
  const pageTitle =
    NAV_ITEMS.find((item) => isActive(item.href))?.label ?? "Partner Portal";

  return (
    <div className="flex min-h-dvh bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#070b14] dark:text-slate-100">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800/80 bg-gradient-to-b from-[#0b132b] via-[#0e1b3a] to-[#080f23] text-white shadow-xl transition-all duration-300 lg:sticky lg:top-0 lg:h-dvh ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${
          mobileOpen ? "w-64 translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link
            href="/partner"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20">
              ES
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <p className="text-base font-bold tracking-tight text-white">
                  Edu<span className="text-amber-400">Skill</span>Vision
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Partner Portal
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!collapsed && code && (
          <div className="mx-3 mt-4 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Centre Code
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-amber-300">
              {code}
            </p>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? label : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-amber-500/20 to-indigo-500/20 text-amber-300 ring-1 ring-amber-400/35"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active
                      ? "text-amber-300"
                      : "text-slate-400 group-hover:text-white"
                  }`}
                />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{label}</span>
                    {href === "/partner/notifications" && unreadNotifications > 0 && (
                      <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                        {unreadNotifications}
                      </span>
                    )}
                    {active && (
                      <ChevronRight className="h-3.5 w-3.5 text-amber-300/80" />
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white lg:flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1120]/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {pageTitle}
              </h2>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                EduSkillVision · Affiliated Centre Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-slate-600 dark:text-slate-300 sm:inline">
              {name}
            </span>
            <Link
              href="/partner/notifications"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                  {unreadNotifications}
                </span>
              )}
            </Link>
            <ThemeToggle />
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}