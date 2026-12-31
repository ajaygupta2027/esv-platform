import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Wallet,
  BarChart3,
  ShieldAlert,
  Award,
  ExternalLink,
} from "lucide-react";
import { db } from "@/lib/infra/db";
import { getFranchiseDetail } from "@/modules/franchise/service";
import { publicUrl } from "@/lib/infra/storage";
import { env } from "@/lib/env";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { setFranchiseFrozenAction } from "@/modules/franchise/admin.actions";
import { manualCreditAction } from "@/modules/payment/admin.actions";

const METHODS = ["UPI", "CASH", "NEFT", "IMPS"] as const;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function FranchiseDetail({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const fr = await getFranchiseDetail(id);
  if (!fr) notFound();

  const affCert = fr.affiliationCert;
  const affPdfUrl = affCert?.pdfKey ? publicUrl(affCert.pdfKey) : null;

  const input =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link
          href="/admin/franchises"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Centres
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{fr.instituteName}</h1>
          <StatusBadge status={fr.status} />
          <span className="font-mono text-xs text-slate-300">{fr.code}</span>
        </div>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Wallet card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Wallet className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-bold">Wallet</h2>
          </div>
          {fr.wallet ? (
            <>
              <p className="mt-3 font-mono text-3xl font-bold text-slate-900 dark:text-white">
                ₹{(fr.wallet.balancePaise / 100).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {fr.wallet.isFrozen
                  ? "Frozen — certificate issuance blocked"
                  : "Active"}
              </p>
              <ul className="mt-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {fr.wallet.transactions.map((t) => (
                  <li
                    key={t.id}
                    className="flex justify-between py-2 text-slate-700 dark:text-slate-300"
                  >
                    <span>
                      {t.type} · {t.refType}
                    </span>
                    <span className="font-mono">
                      {(t.amountPaise / 100).toFixed(2)}
                    </span>
                  </li>
                ))}
                {fr.wallet.transactions.length === 0 && (
                  <li className="py-2 text-slate-500 dark:text-slate-400">
                    No transactions recorded yet.
                  </li>
                )}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Wallet not initialized.
            </p>
          )}
        </section>

        {/* Counts + affiliation cert */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              <h2 className="text-base font-bold">Activity Counts</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex justify-between">
                <span>Students</span>
                <span className="font-mono font-semibold">
                  {fr._count.students}
                </span>
              </li>
              <li className="flex justify-between">
                <span>Enrollments</span>
                <span className="font-mono font-semibold">
                  {fr._count.enrollments}
                </span>
              </li>
              <li className="flex justify-between">
                <span>Certificates</span>
                <span className="font-mono font-semibold">
                  {fr._count.certificates}
                </span>
              </li>
            </ul>
            <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Owner: {fr.ownerName} ·{" "}
              <span className="font-mono">{fr.ownerPhone}</span>
            </p>
          </div>

          {affCert && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Affiliation Certificate
                </h2>
              </div>
              <p className="mt-2 font-mono text-xs text-slate-600 dark:text-slate-300">
                {affCert.serial}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {affPdfUrl && (
                  <a
                    className="underline text-indigo-600 dark:text-amber-400"
                    href={affPdfUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    PDF
                  </a>
                )}
                <Link
                  className="underline text-indigo-600 dark:text-amber-400"
                  href={`/verify/${affCert.verifyCode}`}
                >
                  Verify page
                </Link>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/admin/franchises/${fr.id}/edit`} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">Edit Details</Link>
            <Link href={`/admin/franchises/${fr.id}/users`} className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500">Manage Users</Link>
            <Link href={`/admin/franchises/${fr.id}/intimations`} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500">Payment Intimations</Link>
          </div>
        </section>



        {/* Control + Manual credit */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <ShieldAlert className="h-4 w-4 text-rose-500" />
              <h2 className="text-base font-bold">Centre Controls</h2>
            </div>
            {fr.status === "APPROVED" ? (
              <ConfirmForm
                message="Suspend this centre? Its wallet will be frozen immediately."
                action={setFranchiseFrozenAction}
                className="mt-4"
              >
                <input type="hidden" name="id" value={fr.id} />
                <input type="hidden" name="freeze" value="1" />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-500"
                >
                  Suspend Centre
                </button>
              </ConfirmForm>
            ) : fr.status === "SUSPENDED" ? (
              <ConfirmForm
                message="Reactivate this centre and unfreeze its wallet?"
                action={setFranchiseFrozenAction}
                className="mt-4"
              >
                <input type="hidden" name="id" value={fr.id} />
                <input type="hidden" name="freeze" value="0" />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
                >
                  Reactivate Centre
                </button>
              </ConfirmForm>
            ) : (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Controls apply only to approved or suspended centres.
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Suspension requires Super Admin privileges.
            </p>
          </div>

          {/* Manual credit form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Offline payment add karein (UPI/Cash/Bank)
            </h2>
            <form action={manualCreditAction} className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="franchiseId" value={fr.id} />
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Amount (₹)
                </label>
                <input
                  name="rupees"
                  type="number"
                  min={100}
                  max={200000}
                  required
                  className={input}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Method
                </label>
                <select name="method" className={input}>
                  {METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  UTR / ref no.
                </label>
                <input
                  name="utr"
                  placeholder="CASH ke liye optional"
                  className={input}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Paid on
                </label>
                <input name="paidOn" type="date" className={input} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Note
                </label>
                <input
                  name="note"
                  placeholder="Optional context"
                  className={input}
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105"
                >
                  Wallet credit karein
                </button>
              </div>
            </form>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Ledger me refType MANUAL dikhega; receipt notification partner ko chala jayega.
            </p>
          </div>
        </section>
      </div>

      {/* Affiliation cert section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Affiliation Certificate
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Centre-level authorization PDF stored in Cloudflare R2.
              </p>
            </div>
          </div>

          {affCert ? (
            <div className="flex flex-wrap items-center gap-3">
              {affPdfUrl ? (
                <a
                  href={affPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-105"
                >
                  View / Download PDF <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Public URL pending
                </span>
              )}
            </div>
          ) : (
            <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {fr.status === "APPROVED"
                ? "Not linked yet — check worker/DB sync"
                : "Available after approval"}
            </span>
          )}
        </div>

        {affCert?.serial && (
          <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Serial: {affCert.serial} · Issued:{" "}
            {new Date(affCert.issuedAt).toLocaleDateString("en-IN")}
          </p>
        )}
      </section>
    </div>
  );
}