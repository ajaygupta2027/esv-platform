import Link from "next/link";
import {
  ArrowLeft,
  User,
  Lock,
  Bell,
  Shield,
  Smartphone,
  Building2,
  Mail,
  Phone,
  AlertTriangle,
} from "lucide-react";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { TotpSetup } from "@/components/auth/totp-setup";
import {
  updatePartnerProfileAction,
  changePartnerPasswordAction,
  updateNotificationPrefsAction,
} from "@/modules/partner/settings.actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PartnerSettingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, phone: true, totpSecret: true, lastLoginAt: true, createdAt: true },
  });

  const franchise = await db.franchise.findFirst({
    where: { users: { some: { id: session.user.id } } },
    select: { id: true, code: true, instituteName: true, ownerName: true, ownerEmail: true, ownerPhone: true, status: true },
  });

  const prefsRow = await db.appSetting.findUnique({ where: { key: `notif_prefs_${session.user.id}` } });
  const prefs = prefsRow ? JSON.parse(prefsRow.value) : { email: true, inapp: true };

  const recentLogins = await db.user.findUnique({
    where: { id: session.user.id },
    select: { lastLoginAt: true },
  });

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  const label = "text-xs font-semibold text-slate-700 dark:text-slate-300";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link
          href="/partner"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-300/30 text-amber-300">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Partner Portal
            </p>
            <h1 className="text-2xl font-bold">Account Settings</h1>
            <p className="text-xs text-slate-300">
              Profile, security, aur notification preferences manage karein
            </p>
          </div>
        </div>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Profile Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Profile Information</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Portal login details</p>
            </div>
          </div>

          <form action={updatePartnerProfileAction} className="mt-5 space-y-4">
            <div>
              <label className={label} htmlFor="name">
                Portal User Name
              </label>
              <input
                id="name"
                name="name"
                defaultValue={user?.name ?? ""}
                required
                className={input}
              />
              <p className="mt-1 text-[11px] text-slate-500">Ye naam portal header me dikhega.</p>
            </div>
            <div>
              <label className={label} htmlFor="phone">
                Mobile Number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                maxLength={10}
                defaultValue={user?.phone ?? ""}
                placeholder="10-digit mobile"
                className={input}
              />
              <p className="mt-1 text-[11px] text-slate-500">OTP alerts aur 2FA ke liye use hota hai.</p>
            </div>
            <div>
              <label className={label} htmlFor="contactName">
                Centre Contact Name (owner record sync)
              </label>
              <input
                id="contactName"
                name="contactName"
                defaultValue={franchise?.ownerName ?? ""}
                className={input}
              />
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                <span className="font-semibold">Login email:</span>
                <span className="font-mono">{user?.email ?? "—"}</span>
              </div>
              <p className="mt-1 text-slate-500">Email change karne ke liye admin se contact karein (security reason).</p>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Save Profile
            </button>
          </form>
        </section>

        {/* 2. Centre Information (read-only) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Centre Information</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Franchise details (read-only)</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <dt className="text-slate-600 dark:text-slate-400">Centre Code</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">{franchise?.code ?? "—"}</dd>
            </div>
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <dt className="text-slate-600 dark:text-slate-400">Institute</dt>
              <dd className="text-right font-semibold text-slate-900 dark:text-white">{franchise?.instituteName}</dd>
            </div>
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <dt className="text-slate-600 dark:text-slate-400">Status</dt>
              <dd>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  franchise?.status === "APPROVED" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                  franchise?.status === "SUSPENDED" ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300" :
                  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}>
                  {franchise?.status ?? "—"}
                </span>
              </dd>
            </div>
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <dt className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Phone className="h-3.5 w-3.5" /> Registered Phone
              </dt>
              <dd className="font-mono text-slate-900 dark:text-white">{franchise?.ownerPhone ?? "—"}</dd>
            </div>
            <div className="flex items-start justify-between">
              <dt className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Mail className="h-3.5 w-3.5" /> Registered Email
              </dt>
              <dd className="font-mono text-slate-900 dark:text-white">{franchise?.ownerEmail ?? "—"}</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            Centre details change karne ke liye admin support se contact karein.
          </p>
        </section>

        {/* 3. Password Change */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Change Password</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Strong password rakhein (8+ chars)</p>
            </div>
          </div>

          <form action={changePartnerPasswordAction} className="mt-5 space-y-4">
            <div>
              <label className={label} htmlFor="current">
                Current Password
              </label>
              <input
                id="current"
                name="current"
                type="password"
                required
                autoComplete="current-password"
                className={input}
              />
            </div>
            <div>
              <label className={label} htmlFor="password">
                New Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={input}
              />
              <p className="mt-1 text-[11px] text-slate-500">Kam se kam 8 characters — letters, numbers aur symbols mix karein.</p>
            </div>
            <div>
              <label className={label} htmlFor="confirm">
                Confirm New Password
              </label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Update Password
            </button>
          </form>
        </section>

        {/* 4. Two-Factor Authentication */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Two-Factor Authentication</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user?.totpSecret ? "Enabled — login par extra code chahiye" : "Not enabled"}
              </p>
            </div>
          </div>
          <div className="mt-5">
            <TotpSetup hasTotp={!!user?.totpSecret} />
          </div>
          {user?.totpSecret && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <Shield className="mt-0.5 h-4 w-4 shrink-0" />
              <span>2FA active hai — agar authenticator app kho jaye to admin ko contact karke reset karwayein.</span>
            </p>
          )}
        </section>

        {/* 5. Notification Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Kaise alerts chahiye?</p>
            </div>
          </div>

          <form action={updateNotificationPrefsAction} className="mt-5 space-y-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-800/60">
              <input
                type="checkbox"
                name="emailNotif"
                defaultChecked={prefs.email}
                className="mt-1 accent-amber-500"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Email notifications</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Wallet receipts, certificates, price updates aur security alerts aapke email ({user?.email}) par jayenge.
                </p>
              </div>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-800/60">
              <input
                type="checkbox"
                name="inappNotif"
                defaultChecked={prefs.inapp}
                className="mt-1 accent-amber-500"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">In-app notifications (bell icon)</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Dashboard ke andar bell icon me unread alerts dikhenge.
                </p>
              </div>
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Save Preferences
            </button>
          </form>
        </section>

        {/* 6. Security Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-amber-400 dark:bg-slate-800">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Security Overview</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Account activity summary</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="text-xs text-slate-600 dark:text-slate-400">Account created</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="text-xs text-slate-600 dark:text-slate-400">Last login</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {recentLogins?.lastLoginAt
                  ? new Date(recentLogins.lastLoginAt).toLocaleString("en-IN")
                  : "Never"}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="text-xs text-slate-600 dark:text-slate-400">Two-factor status</dt>
              <dd className="mt-1">
                {user?.totpSecret ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Shield className="h-3 w-3" /> Enabled
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                    <AlertTriangle className="h-3 w-3" /> Not enabled
                  </span>
                )}
              </dd>
            </div>
          </dl>

          {!user?.totpSecret && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
              <b>Recommendation:</b> 2FA enable karein — account compromise se bachav ke liye upar wale section me "2FA setup karein" button dabayein.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}