import Link from "next/link";
import {
  IndianRupee,
  Award,
  BookOpen,
  Building2,
  ShieldCheck,
  UserCircle2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  SlidersHorizontal,
  Lock,
  Smartphone,
  KeyRound,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { getPriceConfig } from "@/modules/settings/service";
import {
  updatePriceAction,
  updatePlatformSettingsAction,
  updateOtpChannelAction,
  updateFeeSettingsAction,
  updateTestModeAction,  // ← YE ADD KARO
} from "@/modules/settings/admin.actions";
import { isStorageConfigured } from "@/lib/infra/storage";
import { Banner } from "@/components/admin/bits";
import { db } from "@/lib/infra/db";
import { auth } from "@/modules/auth/auth";
import { changeAdminPasswordAction } from "@/modules/admin/security.actions";
import { TotpSetup } from "@/components/auth/totp-setup";
import { updateRenewalSettingsAction } from "@/modules/settings/admin.actions";
import { Gift } from "lucide-react";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminSettingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();  // ← YE LINE ADD KARO

  const adminUser = session?.user?.id
    ? await db.user.findUnique({ where: { id: session.user.id }, select: { totpSecret: true } })
    : null;

  const priceConfig = await getPriceConfig();
  const storageOk = isStorageConfigured();
  const otpChannelRow = await db.appSetting.findUnique({ where: { key: "STUDENT_OTP_CHANNEL" } });
  const otpChannel: "email" | "whatsapp" = otpChannelRow?.value === "whatsapp" ? "whatsapp" : "email";

  const validityDays = await db.appSetting.findUnique({ where: { key: "AFFILIATION_VALIDITY_DAYS" } });
  const graceDays = await db.appSetting.findUnique({ where: { key: "GRACE_PERIOD_DAYS" } });
  const offerEnabled = (await db.appSetting.findUnique({ where: { key: "OFFER_ENABLED" } }))?.value === "true";
  const offerTitle = (await db.appSetting.findUnique({ where: { key: "OFFER_TITLE" } }))?.value ?? "";
  const offerDesc = (await db.appSetting.findUnique({ where: { key: "OFFER_DESCRIPTION" } }))?.value ?? "";
  const offerBonus = Number((await db.appSetting.findUnique({ where: { key: "OFFER_WALLET_BONUS_PAISE" } }))?.value ?? 0) / 100;
  const offerValidUntil = (await db.appSetting.findUnique({ where: { key: "OFFER_VALID_UNTIL" } }))?.value ?? "";
  const initialFee = Number((await db.appSetting.findUnique({ where: { key: "INITIAL_FEE_DISPLAY" } }))?.value ?? 1999);
  const renewalFee = Number((await db.appSetting.findUnique({ where: { key: "RENEWAL_FEE_DISPLAY" } }))?.value ?? 999);

  const testModeOn = (await db.appSetting.findUnique({ where: { key: "TEST_MODE_ENABLED" } }))?.value === "true";
const testAdminEmail = (await db.appSetting.findUnique({ where: { key: "TEST_ADMIN_EMAIL" } }))?.value ?? "vikrambarman1207@gmail.com";
const testFranchiseEmail = (await db.appSetting.findUnique({ where: { key: "TEST_FRANCHISE_EMAIL" } }))?.value ?? "vikram98263@gmail.com";


  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  const label = "text-xs font-semibold text-slate-700 dark:text-slate-300";

  const integrations = [
    { name: "PostgreSQL Database", ok: true, note: "Connected via Prisma" },
    {
      name: "Cloudflare R2 / S3 Storage",
      ok: storageOk,
      note: storageOk ? "Signed & public URLs ready" : "Missing R2 environment keys",
    },
    {
      name: "Resend Transactional Mail",
      ok: Boolean(process.env.RESEND_API_KEY),
      note: process.env.RESEND_API_KEY ? "Configured" : "Fallback warning logs active",
    },
    {
      name: "Razorpay Payment Gateway",
      ok: Boolean(process.env.RAZORPAY_KEY_ID),
      note: process.env.RAZORPAY_KEY_ID ? "Ready" : "Scheduled for Phase 3",
    },
  ];

  const modules = [
    {
      title: "Courses Catalog",
      desc: "Create courses and toggle active availability without breaking snapshots.",
      href: "/admin/courses",
      icon: BookOpen,
    },
    {
      title: "Accreditations",
      desc: "Manage ISO, MSME, and NGO badges shown on certificates.",
      href: "/admin/accreditations",
      icon: Award,
    },
    {
      title: "Franchises",
      desc: "Inspect wallets, suspend centres, or reactivate frozen accounts.",
      href: "/admin/franchises",
      icon: Building2,
    },
    {
      title: "Audit Log",
      desc: "Review immutable actor trails across every admin mutation.",
      href: "/admin/audit",
      icon: ShieldCheck,
    },
    {
      title: "Profile & Security",
      desc: "Update administrator contact details and rotate password.",
      href: "/admin/profile",
      icon: UserCircle2,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Configuration Hub
        </p>
        <h1 className="mt-1 text-2xl font-bold">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-300">
          Manage certificate pricing, notice policies, support defaults, access
          rules, and integration health from one workspace.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Certificate Pricing */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Certificate Pricing
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Current rate:{" "}
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    ₹
                    {((priceConfig?.valuePaise ?? 0) / 100).toLocaleString(
                      "en-IN"
                    )}
                  </span>
                </p>
              </div>
            </div>
            <Link
              href="/admin/pricing"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400"
            >
              Price history
            </Link>
          </div>

          <form action={updatePriceAction} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  New Rate (INR)
                </label>
                <input
                  name="rupees"
                  required
                  placeholder="250"
                  className={input}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Effective Date
                </label>
                <input
                  name="effectiveFrom"
                  type="date"
                  required
                  min={tomorrow.toISOString().slice(0, 10)}
                  className={input}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Partner Notice Note
              </label>
              <input
                name="note"
                placeholder="Revised per-certificate wallet fee"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105"
            >
              Update Pricing
            </button>
          </form>
        </section>

        {/* Organization & Operations Defaults */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Organization &amp; Policy Defaults
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes are recorded in the immutable audit log.
              </p>
            </div>
          </div>

          <form action={updatePlatformSettingsAction} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Notice Days
                </label>
                <input
                  name="noticeDays"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={1}
                  className={input}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Support Email
                </label>
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue="info@eduskillvision.com"
                  className={input}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Support Mobile
                </label>
                <input
                  name="supportPhone"
                  maxLength={10}
                  defaultValue="8463065317"
                  className={input}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Partner Banner / Maintenance Note
              </label>
              <input
                name="maintenanceNotice"
                placeholder="Optional announcement for partner portals"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Save Policy Defaults
            </button>
          </form>
        </section>


        {/* Admin Security */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Administrator Security
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Apna password rotate karein aur 2FA setup karein (Super Admin ke liye recommended)
              </p>
            </div>
          </div>

          <form action={changeAdminPasswordAction} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="current">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="password">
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
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="confirm">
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
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Update Password
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Two-Factor Authentication</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {adminUser?.totpSecret ? "✓ 2FA enabled — har login par authenticator code chahiye" : "Abhi enabled nahi — strongly recommended"}
            </p>
            <div className="mt-3">
              <TotpSetup hasTotp={!!adminUser?.totpSecret} />
            </div>
          </div>
        </section>
      </div>



      {/* Student Login / OTP Delivery */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:col-span-2">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Student Login / OTP Delivery
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current active channel:{" "}
              <span className="font-mono font-semibold uppercase text-slate-800 dark:text-slate-200">
                {otpChannel}
              </span>
            </p>
          </div>
        </div>

        <form action={updateOtpChannelAction} className="mt-5 space-y-4">
          <fieldset>
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Primary delivery channel
            </legend>
            <div className="mt-2 space-y-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-800/60">
                <input
                  type="radio"
                  name="channel"
                  value="email"
                  defaultChecked={otpChannel === "email"}
                  className="mt-1 accent-amber-500"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Email (recommended)</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Zero regulatory dependency. Students ke registered email par OTP jata hai. Agar email nahi hai to fallback chain WhatsApp try karta hai.
                  </p>
                </div>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-800/60">
                <input
                  type="radio"
                  name="channel"
                  value="whatsapp"
                  defaultChecked={otpChannel === "whatsapp"}
                  className="mt-1 accent-amber-500"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">WhatsApp Business</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Meta portfolio verify hone ke baad Notifications console me template ID map karna padega. Usse pehle yahan select karne par bhi system gracefully email par fallback karega — login kabhi block nahi hoga.
                  </p>
                </div>
              </label>
            </div>
          </fieldset>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="font-semibold">SMS OTP permanently disabled hai (DLT registration required nahi)</p>
            <p className="mt-1">
              Chain hamesha Email → WhatsApp try karti hai. Agar student ke paas email nahi hai aur WhatsApp bhi configure nahi, to clear message dikhta hai: "Centre se apna email add karwayein."
            </p>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-105"
          >
            Save OTP Channel
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Franchise Fee & Offers</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Public page par dikhega + approval ke time apply hoga</p>
          </div>
        </div>

        <form action={updateFeeSettingsAction} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Initial Fee (₹)</label>
              <input name="initialFee" type="number" defaultValue={initialFee} className={input} />
            </div>
            <div>
              <label className={label}>Renewal Fee (₹)</label>
              <input name="renewalFee" type="number" defaultValue={renewalFee} className={input} />
            </div>
          </div>

          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-950/20">
            <label className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
              <input type="checkbox" name="offerEnabled" defaultChecked={offerEnabled} className="accent-amber-500" />
              Enable Current Offer
            </label>

            <div className="mt-3 space-y-3">
              <div>
                <label className={label}>Offer Title</label>
                <input name="offerTitle" defaultValue={offerTitle} placeholder="e.g. Diwali Special 2026" className={input} />
              </div>
              <div>
                <label className={label}>Offer Description</label>
                <textarea name="offerDesc" rows={2} defaultValue={offerDesc} placeholder="Apply now and get ₹500 wallet credit free" className={input} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={label}>Wallet Bonus (₹)</label>
                  <input name="offerBonus" type="number" defaultValue={offerBonus} className={input} />
                </div>
                <div>
                  <label className={label}>Valid Until</label>
                  <input name="offerValidUntil" type="date" defaultValue={offerValidUntil} className={input} />
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105">
            Save Fee & Offer Settings
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
            <RefreshCw className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Renewal Policy</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Validity duration aur grace period</p>
          </div>
        </div>
        <form action={updateRenewalSettingsAction} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Validity Period (days)</label>
            <input name="validityDays" type="number" defaultValue={validityDays ? Number(validityDays.value) : 365} className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Franchise approval ke baad kitne din valid rahega</p>
          </div>
          <div>
            <label className={label}>Grace Period (days)</label>
            <input name="graceDays" type="number" defaultValue={graceDays ? Number(graceDays.value) : 15} className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Expiry ke baad kitne din tak renewal allowed</p>
          </div>
          <div className="sm:col-span-2">
            <button className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:brightness-110">
              Save Renewal Policy
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-6 dark:border-amber-500/30 dark:bg-amber-950/20">
  <div className="flex items-center gap-3 border-b border-amber-200 pb-4 dark:border-amber-500/30">
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
      <AlertTriangle className="h-5 w-5" />
    </div>
    <div>
      <h2 className="text-base font-bold text-amber-900 dark:text-amber-100">Test Mode Configuration</h2>
      <p className="text-xs text-amber-800 dark:text-amber-300">
        Testing ke liye — production revenue ko protect karta hai
      </p>
    </div>
  </div>

  <form action={updateTestModeAction} className="mt-5 space-y-4">
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-500/30 dark:bg-slate-900">
      <input type="checkbox" name="testModeEnabled" defaultChecked={testModeOn} className="mt-1 accent-amber-500" />
      <div>
        <p className="text-sm font-bold text-amber-900 dark:text-amber-100">Enable Test Mode</p>
        <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
          ON = Razorpay calls skip, test transactions virtual, reports me test data exclude.
          <br />OFF = Production mode — saari transactions real.
        </p>
      </div>
    </label>

    <div className="rounded-xl bg-white p-4 dark:bg-slate-900">
      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Test Credentials (read-only)</p>
      <dl className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-400">Test Admin:</dt>
          <dd className="font-mono text-slate-900 dark:text-white">{testAdminEmail}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-400">Test Franchise:</dt>
          <dd className="font-mono text-slate-900 dark:text-white">{testFranchiseEmail}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600 dark:text-slate-400">Test Student Phone:</dt>
          <dd className="font-mono text-slate-900 dark:text-white">9999999999</dd>
        </div>
      </dl>
      <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
        ⚠️ Password change karne ke liye test account se login karke "Change Password" use karein.
      </p>
    </div>

    <button type="submit" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105">
      {testModeOn ? "Disable Test Mode (Go Live)" : "Enable Test Mode"}
    </button>
  </form>
</section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Integrations Status */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Infrastructure &amp; Integrations
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {integrations.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.note}
                  </p>
                </div>
                {item.ok ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* RBAC & Governance */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Access Control &amp; Governance
            </h2>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="font-semibold text-slate-900 dark:text-white">
                Super Admin Only
              </dt>
              <dd className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Certificate pricing updates, platform defaults, and suspending or
                reactivating affiliated centres.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="font-semibold text-slate-900 dark:text-white">
                Admin &amp; Super Admin
              </dt>
              <dd className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Franchise application reviews, approvals, course catalog edits,
                and accreditation updates.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <dt className="font-semibold text-slate-900 dark:text-white">
                Wallet Freeze Enforcement
              </dt>
              <dd className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Suspending a centre sets status to SUSPENDED and freezes its
                wallet atomically.
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Module Shortcuts */}
      <div>
        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Admin Modules
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ title, desc, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition group-hover:bg-gradient-to-br group-hover:from-amber-400 group-hover:to-orange-500 group-hover:text-slate-950 dark:bg-slate-800 dark:text-slate-200">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {desc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-amber-400">
                Open module <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
