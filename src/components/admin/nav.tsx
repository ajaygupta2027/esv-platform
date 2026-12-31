"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/modules/auth/actions";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/applications", "Applications"],
  ["/admin/franchises", "Franchises"],
  ["/admin/categories", "Categories"],
  ["/admin/courses", "Courses"],
  ["/admin/accreditations", "Accreditations"],
  ["/admin/pricing", "Pricing"],
  ["/admin/audit", "Audit log"],
  ["/admin/notifications", "Notifications"],
  ["/admin/reports", "Reports"],
] as const;

export function AdminNav({ name }: { name?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="border-b border-navy-900/10 bg-navy-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/admin" className="font-display text-lg font-bold">
          ESV <span className="text-gold-300">Admin</span>
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={
                pathname === href ||
                (href !== "/admin" && pathname.startsWith(href))
                  ? "font-semibold text-gold-300"
                  : "text-white/70 hover:text-white"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-white/60">{name}</span>
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-md border border-white/25 px-3 py-1 text-xs hover:bg-white/10"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
