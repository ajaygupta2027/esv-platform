import Link from "next/link";
import { Wallet, Award, IndianRupee, ArrowRight } from "lucide-react";
import { db } from "@/lib/infra/db";
import { auth } from "@/modules/auth/auth";
import { getWalletSummary } from "@/modules/wallet/service";
import { getPriceConfig } from "@/modules/settings/service";
import { AffiliationCertCard } from "@/components/partner/affiliation-cert-card";

export default async function PartnerDashboard() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        franchiseId: true,
        franchise: {
          select: {
            id: true,
            code: true,
            instituteName: true,
            status: true,
            affiliationCert: {
              select: {
                serial: true,
                verifyCode: true,
                pdfKey: true,
                issuedAt: true,
              },
            },
            _count: { select: { certificates: true } },
          },
        },
      },
    })
    : null;

  const franchise = user?.franchise;
  const franchiseId = user?.franchiseId;

  const affCert =
    franchise?.affiliationCert ??
    (franchiseId
      ? await db.certificate.findFirst({
        where: { franchiseId, kind: "AFFILIATION", pdfKey: { not: null } },
        orderBy: { issuedAt: "desc" },
        select: { serial: true, verifyCode: true, pdfKey: true, issuedAt: true },
      })
      : null);

  const summary = franchiseId ? await getWalletSummary(franchiseId) : null;
  const price = await getPriceConfig();

  const rawCert = franchise?.affiliationCert as
    | {
      serial?: string | null;
      verifyCode?: string | null;
      pdfKey?: string | null;
      key?: string | null;
      issuedAt?: Date | string | null;
    }
    | null
    | undefined;

  const certKey = rawCert?.pdfKey ?? rawCert?.key ?? null;
  const totalCertRows = franchise?._count.certificates ?? 0;
  const issuedStudentCerts = Math.max(0, totalCertRows - (rawCert ? 1 : 0));

  const cards = [
    {
      label: "Wallet Balance",
      value: `₹${((summary?.wallet.balancePaise ?? 0) / 100).toLocaleString("en-IN")}`,
      meta: summary?.wallet.isFrozen ? "Frozen" : "Active",
      icon: Wallet,
      accent: "from-emerald-500 to-teal-600",
    },
    {
      label: "Per-Certificate Fee",
      value: `₹${((price?.valuePaise ?? 0) / 100).toLocaleString("en-IN")}`,
      meta: price
        ? `Effective ${new Date(price.effectiveFrom).toLocaleDateString("en-IN")}`
        : "Not configured",
      icon: IndianRupee,
      accent: "from-amber-400 to-orange-500",
    },
    {
      label: "Certificates Issued",
      value: issuedStudentCerts.toLocaleString("en-IN"),
      meta: "Student credentials issued",
      icon: Award,
      accent: "from-indigo-500 to-purple-600",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Affiliated Centre
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              {franchise?.instituteName ?? "Partner Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Track your prepaid wallet balance, current certificate rate, and
              recharge orders.
            </p>
          </div>
          <Link
            href="/partner/wallet"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-md transition hover:brightness-105"
          >
            Recharge Wallet <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {franchise?.status === "SUSPENDED" && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200">
          Your centre is currently suspended. Certificate issuance and wallet
          recharges are paused until support reactivates your account.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, meta, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
                  {value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {meta}
            </p>
          </div>
        ))}
      </div>

      <AffiliationCertCard
        instituteName={franchise?.instituteName ?? "Affiliated Centre"}
        code={franchise?.code}
        serial={affCert?.serial}
        verifyCode={affCert?.verifyCode}
        pdfKey={affCert?.pdfKey}
        issuedAt={affCert?.issuedAt}
      />


      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
        Pricing revision notices and WhatsApp/Email delivery alerts will appear
        here in Phase 5.
      </div>
    </div>
  );
}
