"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  FileCheck2,
  Building2,
  BookOpen,
  Award,
  IndianRupee,
  ShieldCheck,
  Settings,
  UserCircle2,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  Bell,
  BookAIcon,
  Wallet2Icon,
  Inbox,
} from "lucide-react";
import { signOutAction } from "@/modules/auth/actions";
import { ThemeToggle } from "./theme-provider";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type NavGroup = {
  label: string;
  items: readonly NavItem[];
};

const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/applications", label: "Applications", icon: FileCheck2 },
      { href: "/admin/franchises", label: "Franchises", icon: Building2 },
    ],
  },
  {
    label: "Catalog & Trust",
    items: [
      { href: "/admin/categories", label: "Categories", icon: BookAIcon },
      { href: "/admin/category-requests", label: "Category Requests", icon: Inbox },
      { href: "/admin/courses", label: "Courses", icon: BookOpen },
      { href: "/admin/accreditations", label: "Accreditations", icon: Award },
      { href: "/admin/pricing", label: "Pricing", icon: IndianRupee },
      { href: "/admin/renewals", label: "Renewals", icon: Wallet2Icon },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/audit", label: "Audit Log", icon: ShieldCheck },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/profile", label: "Profile", icon: UserCircle2 },
    ],
  },
];

type Props = {
  userName?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  unreadNotifications?: number;
  pendingCategoryRequests?: number;
  children: React.ReactNode;
};

export function AdminShell({
  userName,
  userEmail,
  userRole,
  unreadNotifications = 0,
  pendingCategoryRequests = 0,
  children,
}: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (userName ?? "Admin")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const pageTitle =
    allItems.find((item) => isActive(item.href))?.label ?? "Admin Console";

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
            href="/admin"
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
                  Admin Console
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

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {group.label}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  return (
                    <li key={href}>
                      <Link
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
                            {href === "/admin/category-requests" && pendingCategoryRequests > 0 && (
                              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                                {pendingCategoryRequests}
                              </span>
                            )}
                            {active && (
                              <ChevronRight className="h-3.5 w-3.5 text-amber-300/80" />
                            )}
                          </>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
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
                EduSkillVision · ISO 9001:2015 HQ Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/admin/applications"
              aria-label="Review applications and notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </Link>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-1 pr-2.5 shadow-xs transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-amber-500 text-xs font-bold text-white">
                  {initials}
                </div>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="max-w-[120px] truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {userName ?? "Admin"}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {(userRole ?? "ADMIN").replace(/_/g, " ")}
                  </p>
                </div>
              </button>

              {menuOpen && (
                <>
                  <div
                    onClick={() => setMenuOpen(false)}
                    className="fixed inset-0 z-10"
                  />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {userName ?? "Admin"}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {userEmail ?? ""}
                      </p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/admin/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <UserCircle2 className="h-4 w-4" /> My Profile
                      </Link>
                      <Link
                        href="/admin/settings"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-4 w-4" /> Settings
                      </Link>
                    </div>
                    <form
                      action={signOutAction}
                      className="border-t border-slate-100 pt-1 dark:border-slate-800"
                    >
                      <button
                        type="submit"
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}