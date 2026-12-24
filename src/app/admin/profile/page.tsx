import { redirect } from "next/navigation";
import { Shield, KeyRound, UserCheck } from "lucide-react";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import {
  updateProfileAction,
  changePasswordAction,
} from "@/modules/auth/profile.actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminProfilePage({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });
  if (!user) redirect("/login");

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-white/10 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Apni personal details aur account password yahan se manage karein.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900/70">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5 dark:border-white/10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-amber-500 font-display text-xl font-bold text-white shadow-md">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {user.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Shield className="h-3 w-3" /> {user.role.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          <form action={updateProfileAction} className="mt-5 space-y-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <UserCheck className="h-3.5 w-3.5" /> Full Name
              </label>
              <input
                name="name"
                required
                defaultValue={user.name}
                className={input}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mobile Number
              </label>
              <input
                name="phone"
                maxLength={10}
                defaultValue={user.phone ?? ""}
                placeholder="10-digit mobile"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              Save Profile
            </button>
          </form>
        </section>

        {/* Password Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900/70">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-5 dark:border-white/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Change Password
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Strong password (minimum 8 characters) use karein.
              </p>
            </div>
          </div>

          <form action={changePasswordAction} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Current Password
              </label>
              <input
                name="currentPassword"
                type="password"
                required
                className={input}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <input
                name="newPassword"
                type="password"
                required
                minLength={8}
                className={input}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Confirm New Password
              </label>
              <input
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:brightness-105"
            >
              Update Password
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
