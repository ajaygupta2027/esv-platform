import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Users } from "lucide-react";
import { getApplicationDetail } from "@/modules/franchise/service";
import { getPrivateUrl } from "@/lib/infra/storage";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import {
  setUnderReviewAction,
  approveApplicationAction,
  decideApplicationAction,
} from "@/modules/franchise/admin.actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function ApplicationDetail({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const app = await getApplicationDetail(id);
  if (!app) notFound();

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

  const open = ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(
    app.status
  );
  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div>
          <Link
            href="/admin/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline"
          >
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
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Institute &amp; Owner Details
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Owner
                </dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {app.ownerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Mobile
                </dt>
                <dd className="font-mono text-slate-900 dark:text-white">
                  {app.ownerPhone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Email
                </dt>
                <dd className="text-slate-900 dark:text-white">
                  {app.ownerEmail}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  City / State
                </dt>
                <dd className="text-slate-900 dark:text-white">
                  {app.city}, {app.state}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Address
                </dt>
                <dd className="text-slate-800 dark:text-slate-200">
                  {app.address}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Categories
                </dt>
                <dd className="text-slate-800 dark:text-slate-200">
                  {(docs.categories ?? []).join(", ") || "-"}
                </dd>
              </div>
              {docs.message && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    Notes
                  </dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {docs.message}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Documents
              </h2>
            </div>
            {docUrls.length === 0 && (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {docs.docsPending
                  ? "Documents were not uploaded during submission; request them during review."
                  : "No documents attached."}
              </p>
            )}
            <ul className="mt-3 space-y-2 text-sm">
              {docUrls.map((d, i) => (
                <li key={d.key}>
                  {d.url ? (
                    <a
                      className="font-medium text-indigo-600 underline dark:text-amber-400"
                      href={d.url}
                      target="_blank"
                      rel="noopener"
                    >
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
          </section>

          {app.users.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Linked Portal Users
                </h2>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {app.users.map((u) => (
                  <li key={u.id}>
                    {u.email} ·{" "}
                    <span className="font-mono text-xs uppercase">{u.role}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          {open ? (
            <>
              {app.status === "SUBMITTED" && (
                <ConfirmForm
                  message="Move this application to under-review status?"
                  action={setUnderReviewAction}
                  className="w-full"
                >
                  <input type="hidden" name="id" value={app.id} />
                  <button
                    type="submit"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    Mark Under Review
                  </button>
                </ConfirmForm>
              )}

              <ConfirmForm
                message="Approve this centre? A code, wallet, and partner account will be created."
                action={approveApplicationAction}
                className="w-full"
              >
                <input type="hidden" name="id" value={app.id} />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
                >
                  Approve &amp; Affiliate
                </button>
              </ConfirmForm>

              <form
                action={decideApplicationAction}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <input type="hidden" name="id" value={app.id} />
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Review Note (required for rejection or changes)
                </label>
                <textarea
                  name="reason"
                  required
                  minLength={10}
                  rows={3}
                  className={input}
                  placeholder="Specify missing documents or reasons..."
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="submit"
                    name="decision"
                    value="CHANGES_REQUESTED"
                    className="rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
                  >
                    Request Changes
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="REJECTED"
                    className="rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
                  >
                    Reject
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              This application has already been decided.
              {app.reviewNote ? ` Note: ${app.reviewNote}` : ""}
              {app.code && (
                <>
                  {" "}
                  Centre:{" "}
                  <Link
                    className="font-semibold text-indigo-600 underline dark:text-amber-400"
                    href={`/admin/franchises/${app.id}`}
                  >
                    {app.code}
                  </Link>
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
