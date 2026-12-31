import type { Metadata } from "next";
import { db } from "@/lib/infra/db";
import { ApplyForm } from "@/components/public/apply-form";
import {
  Award,
  Monitor,
  FileText,
  Users,
  Wallet,
  Bell,
  BookOpen,
  HeadphonesIcon,
  TrendingUp,
  Package,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Franchise Application",
  description: "Apne institute ko EduSkillVision centre banayein. Initial fee ₹1999, renewal ₹999/year.",
};

export default async function ApplyPage() {
  const categories = await db.category.findMany({
    where: { active: true },
    select: { name: true },
    orderBy: { name: "asc" },
  });

  const offerEnabled = (await db.appSetting.findUnique({ where: { key: "OFFER_ENABLED" } }))?.value === "true";
  const offerTitle = (await db.appSetting.findUnique({ where: { key: "OFFER_TITLE" } }))?.value ?? "";
  const offerDesc = (await db.appSetting.findUnique({ where: { key: "OFFER_DESCRIPTION" } }))?.value ?? "";
  const offerBonus = Number((await db.appSetting.findUnique({ where: { key: "OFFER_WALLET_BONUS_PAISE" } }))?.value ?? 0) / 100;
  const offerValidUntil = (await db.appSetting.findUnique({ where: { key: "OFFER_VALID_UNTIL" } }))?.value;

  const initialFee = Number((await db.appSetting.findUnique({ where: { key: "INITIAL_FEE_DISPLAY" } }))?.value ?? 1999);
  const renewalFee = Number((await db.appSetting.findUnique({ where: { key: "RENEWAL_FEE_DISPLAY" } }))?.value ?? 999);

  const isOfferValid = offerEnabled && offerValidUntil && new Date(offerValidUntil) > new Date();

  return (
    <main className="mx-auto max-w-7xl px-4 py-16">
      {/* Offer Banner */}
      {isOfferValid && (
        <div className="mb-8 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-6 dark:border-amber-500/50 dark:from-amber-950/30 dark:to-orange-950/30">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" />
                <path d="M4 6v12c0 1.1.9 2 2 2h14v-4" />
                <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Limited Time Offer</p>
              <h3 className="mt-1 font-display text-xl font-bold text-amber-900 dark:text-amber-100">{offerTitle}</h3>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">{offerDesc}</p>
              {offerBonus > 0 && (
                <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Bonus wallet credit: ₹{offerBonus.toLocaleString("en-IN")}
                </p>
              )}
              <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                Valid until: {new Date(offerValidUntil!).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        {/* Left: Benefits & Kit */}
        <aside className="space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-navy-900">Franchise ke liye apply karein</h1>
            <p className="mt-3 text-sm leading-6 text-navy-700/80">
              ESV centre banne par aapko affiliation certificate, partner portal aur certificate generation ki suvidha milti hai.
            </p>
          </div>

          {/* Fee Card */}
          <div className="rounded-2xl border-2 border-navy-900/10 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-700/60">Fee Structure</p>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="font-semibold text-navy-900">Initial Franchise Fee</p>
                  <p className="text-xs text-navy-700/60">1st year affiliation</p>
                </div>
                <p className="font-display text-2xl font-bold text-navy-900">₹{initialFee.toLocaleString("en-IN")}</p>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="font-semibold text-navy-900">Annual Renewal</p>
                  <p className="text-xs text-navy-700/60">From 2nd year onwards</p>
                </div>
                <p className="font-display text-2xl font-bold text-navy-900">₹{renewalFee.toLocaleString("en-IN")}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">How Course Fees Work</p>
              <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                Har category ka apna course fee hai (e.g., DCA ₹950, Beauty ₹1400). Jab aap student admit karte hain, wo fee aapke wallet se deduct hoti hai — aur usi payment se certificate, marksheet, ID card generate hote hain. <b>Alag se koi per-certificate charge nahi.</b>
              </p>
            </div>
          </div>

          {/* Franchise Kit — What You Get */}
          <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 dark:border-emerald-500/30 dark:from-emerald-950/20 dark:to-teal-950/20">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-emerald-600" />
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Franchise Kit — Sab Kuch Milega
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {/* Digital Kit */}
              <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-indigo-600" />
                  <p className="text-sm font-bold text-navy-900 dark:text-white">Digital Kit (Instant Access)</p>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-navy-700/80 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Partner Portal Login</b> — full dashboard access</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Unique Centre Code</b> — e.g., FR/2026/0001</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Affiliation Certificate</b> — downloadable PDF with QR</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Student Certificate Templates</b> — professional designs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Marksheet & ID Card Templates</b> — ready to use</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Pre-loaded Wallet</b> — start issuing immediately</span>
                  </li>
                </ul>
              </div>

              {/* Training & Support */}
              <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <HeadphonesIcon className="h-4 w-4 text-purple-600" />
                  <p className="text-sm font-bold text-navy-900 dark:text-white">Training & Support</p>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-navy-700/80 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Onboarding Call</b> — 30-min portal walkthrough</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>WhatsApp Support Group</b> — quick query resolution</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Video Tutorials</b> — step-by-step guides</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Dedicated Account Manager</b> — for first 3 months</span>
                  </li>
                </ul>
              </div>

              {/* Marketing Materials */}
              <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                  <p className="text-sm font-bold text-navy-900 dark:text-white">Marketing & Branding</p>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-navy-700/80 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>ESV Logo & Brand Kit</b> — for your centre</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Public Directory Listing</b> — students can find you</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Social Media Templates</b> — ready-to-post designs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span><b>Student Enrollment Forms</b> — printable PDFs</span>
                  </li>
                </ul>
              </div>

              {/* Revenue Model */}
              <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-emerald-600" />
                  <p className="text-sm font-bold text-navy-900 dark:text-white">Revenue Model</p>
                </div>
                <div className="mt-2 rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/30">
                  <p className="text-xs text-emerald-900 dark:text-emerald-200">
                    <b>Example:</b> DCA course fee ₹950. Aap 10 students admit karo = <b>₹9,500 revenue</b>. Wallet se ₹9,500 deduct honge, aur aapko 10 certificates + marksheets + ID cards milenge — sab included.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Process */}
          <div className="rounded-2xl border border-navy-900/10 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-700/60">Application Process</p>
            <ol className="mt-3 space-y-3 text-sm text-navy-700/90">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">1</span>
                <span>Form submit karein (2 min)</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">2</span>
                <span>Quick admin verification (same-day / fast-track)</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">3</span>
                <span>Fee settlement (₹{initialFee}) &amp; approval</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">4</span>
                <span>Verify hote hi turant Franchise Code + Partner Panel access</span>
              </li>
            </ol>
            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              Admin verify karte hi login credentials email par aate hain aur panel turant open ho jata hai.
            </p>
          </div>
        </aside>

        {/* Right: Form */}
        <ApplyForm categories={categories.map((c) => c.name)} />
      </div>
    </main>
  );
}