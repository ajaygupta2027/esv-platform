// src/app/student/layout.tsx
import Link from "next/link";
import { LogOut } from "lucide-react";
import { auth } from "@/modules/auth/auth";
import { signOutAction } from "@/modules/auth/actions";
import { ThemeToggle } from "@/components/admin/theme-provider";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 transition-colors dark:bg-[#070b14] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-gradient-to-r from-[#0b132b] via-[#0e1b3a] to-[#080f23] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/student" className="text-lg font-extrabold tracking-tight">
            Edu<span className="text-amber-400">Skill</span>Vision
          </Link>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
            Student Portal
          </span>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-xs text-slate-300 sm:inline">
              {session?.user?.name}
            </span>
            <ThemeToggle />
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
