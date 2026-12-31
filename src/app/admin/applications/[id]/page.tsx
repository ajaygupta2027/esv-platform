import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Users, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { getApplicationDetail } from "@/modules/franchise/service";
import { getPrivateUrl } from "@/lib/infra/storage";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import {
  setUnderReviewAction,
  approveApplicationAction,
  decideApplicationAction,
} from "@/modules/franchise/admin.actions";
import { db } from "@/lib/infra/db";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function ApplicationDetail({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const app = await getApplicationDetail(id);
  if (!app) notFound();

  const offerEnabled = (await db.appSetting.findUnique({ where: { key: "OFFER_ENABLED" } }))?.value === "true";
  const offerTitle = (await db.appSetting.findUnique({ where: { key: "OFFER_TITLE" } }))?.value ?? "";
  const offerBonus = Number((await db.appSetting.findUnique({ where: { key: "OFFER_WALLET_BONUS_PAISE" } }))?.value ?? 0) / 100;
  const offerValidUntil = (await db.appSetting.findUnique({ where: { key: "OFFER_VALID_UNTIL" } }))?.value;
  const isOfferValid = offerEnabled && offerValidUntil && new Date(offerValidUntil) > new Date();

  const docs = (app.docs ?? { keys: [] }) as {
    keys?: string[];
    docsPending?: boolean;
    categories?: string[];
    message?: string | null;
  };

  const docUrls: { key: string; url: string | null }[] = [];
  for (const key of docs.keys ?? []) {
    docUrls.push({ key, url: await getPrivateUrl(key) });
  }

  const open = ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(app.status);
  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div>
          <Link href="/admin/applications" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{app.instituteName}</h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-300">
            {app.applicationNo}
            {app.code ? ` · Centre Code ${app.code}` : ""}
          </p>
        </div>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Left Column: Details */}
        <div className="space-y-6">
          {/* Institute & Owner */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Institute & Owner Details</h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Owner</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{app.ownerName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Mobile</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{app.ownerPhone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="text-slate-900 dark:text-white">{app.ownerEmail}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">City / State</dt>
                <dd className="text-slate-900 dark:text-white">{app.city}, {app.state}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Address</dt>
                <dd className="text-slate-800 dark:text-slate-200">{app.address}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Categories</dt>
                <dd className="text-slate-800 dark:text-slate-200">
                  {(docs.categories ?? []).join(", ") || "—"}
                </dd>
              </div>
              {docs.message && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Notes</dt>
                  <dd className="text-slate-800 dark:text-slate-200">{docs.message}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Documents */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Documents</h2>
            </div>
            {docUrls.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {docs.docsPending
                  ? "Documents were not uploaded during submission; request them during review."
                  : "No documents attached."}
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {docUrls.map((d, i) => (
                  <li key={d.key}>
                    {d.url ? (
                      <a
                        className="inline-flex items-center gap-2 font-medium text-indigo-600 underline dark:text-amber-400"
                        href={d.url}
                        target="_blank"
                        rel="noopener"
                      >
                        <FileText className="h-4 w-4" />
                        Document {i + 1} (5-minute signed link)
                      </a>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        Document {i + 1} — storage unavailable
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Portal Users */}
          {app.users.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Linked Portal Users ({app.users.length})
                </h2>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {app.users.map((u) => (
                  <li key={u.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <span className="font-mono text-xs">{u.email}</span>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {u.role}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Right Column: Actions */}
        <aside className="space-y-4">
          {open ? (
            <>
              {/* Mark Under Review */}
              {app.status === "SUBMITTED" && (
                <ConfirmForm message="Application ko under-review me lein?" action={setUnderReviewAction}>
                  <input type="hidden" name="id" value={app.id} />
                  <button className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Mark under review
                  </button>
                </ConfirmForm>
              )}

              {/* Approve with Payment */}
              <form action={approveApplicationAction} className="space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-950/20">
                <input type="hidden" name="id" value={app.id} />
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">Approve & Collect Payment</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Payment Method</label>
                  <select name="paymentMethod" className={input}>
                    <option value="PENDING">Payment baad me (franchise activate, payment pending)</option>
                    <option value="UPI">UPI</option>
                    <option value="NEFT">NEFT</option>
                    <option value="IMPS">IMPS</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">UTR / Reference Number</label>
                  <input name="utr" placeholder="CASH ke liye optional" className={input} />
                </div>

                <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs dark:bg-amber-950/30">
                  <input type="checkbox" name="applyOffer" className="mt-0.5 accent-amber-500" />
                  <div>
                    <p className="font-semibold text-amber-900 dark:text-amber-200">Apply Current Offer</p>
                    <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                      {offerEnabled && isOfferValid
                        ? `${offerTitle} — ₹${offerBonus} wallet credit bonus`
                        : "Koi active offer nahi hai"}
                    </p>
                  </div>
                </label>

                <button className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:brightness-110">
                  Approve & Activate Franchise
                </button>
              </form>

              {/* Reject / Changes Request */}
              <form action={decideApplicationAction} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <input type="hidden" name="id" value={app.id} />
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-rose-600" />
                  <label className="text-sm font-bold text-slate-900 dark:text-white">Reject / Request Changes</label>
                </div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Reason (kam se kam 10 characters)</label>
                <textarea name="reason" required minLength={10} rows={3} className={input} placeholder="Kya kami hai ya kya chahiye…" />
                <div className="grid grid-cols-2 gap-2">
                  <button name="decision" value="CHANGES_REQUESTED" className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Changes request
                  </button>
                  <button name="decision" value="REJECT" className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <p className="font-semibold">Ye application decide ho chuki hai.</p>
              {app.reviewNote && <p className="mt-2 text-xs text-slate-500">Note: {app.reviewNote}</p>}
              {app.code && (
                <Link className="mt-3 inline-block text-xs font-semibold text-indigo-600 underline dark:text-amber-400" href={`/admin/franchises/${app.id}`}>
                  View Centre: {app.code} →
                </Link>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}