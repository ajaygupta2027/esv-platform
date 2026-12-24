import Link from "next/link";
import { notFound } from "next/navigation";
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
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <>
      <Link href="/admin/applications" className="text-sm text-navy-700 underline">
        ← Applications
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {app.instituteName}
        </h1>
        <StatusBadge status={app.status} />
      </div>
      <Banner ok={sp.ok} error={sp.error} />
      <p className="font-mono text-xs text-navy-700/60">
        {app.applicationNo}
        {app.code ? ` · centre code ${app.code}` : ""}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
            <h2 className="font-semibold text-navy-900">Institute &amp; owner</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div>
                <dt className="text-navy-700/60">Owner</dt>
                <dd>{app.ownerName}</dd>
              </div>
              <div>
                <dt className="text-navy-700/60">Mobile</dt>
                <dd>{app.ownerPhone}</dd>
              </div>
              <div>
                <dt className="text-navy-700/60">Email</dt>
                <dd>{app.ownerEmail}</dd>
              </div>
              <div>
                <dt className="text-navy-700/60">City / State</dt>
                <dd>
                  {app.city}, {app.state}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-navy-700/60">Address</dt>
                <dd>{app.address}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-navy-700/60">Categories</dt>
                <dd>{(docs.categories ?? []).join(", ") || "-"}</dd>
              </div>
              {docs.message && (
                <div className="sm:col-span-2">
                  <dt className="text-navy-700/60">Message</dt>
                  <dd>{docs.message}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
            <h2 className="font-semibold text-navy-900">Documents</h2>
            {docUrls.length === 0 && (
              <p className="mt-2 text-navy-700/70">
                {docs.docsPending
                  ? "Docs upload nahi hue — review call par mangwa lein."
                  : "Koi document nahi."}
              </p>
            )}
            <ul className="mt-2 space-y-1">
              {docUrls.map((d, i) => (
                <li key={d.key}>
                  {d.url ? (
                    <a
                      className="underline"
                      href={d.url}
                      target="_blank"
                      rel="noopener"
                    >
                      Document {i + 1} (5-min link)
                    </a>
                  ) : (
                    <span>Document {i + 1} — storage offline</span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {app.users.length > 0 && (
            <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
              <h2 className="font-semibold text-navy-900">Portal users</h2>
              <ul className="mt-2 space-y-1">
                {app.users.map((u) => (
                  <li key={u.id}>
                    {u.email} · {u.role}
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
                  message="Application ko under-review me lein?"
                  action={setUnderReviewAction}
                  className="w-full"
                >
                  <input type="hidden" name="id" value={app.id} />
                  <button
                    type="submit"
                    className="w-full rounded-md border border-navy-900/20 px-4 py-2 text-sm font-semibold hover:bg-white"
                  >
                    Mark under review
                  </button>
                </ConfirmForm>
              )}

              <ConfirmForm
                message="APPROVE: centre code, wallet aur partner login ban jayega. Confirm?"
                action={approveApplicationAction}
                className="w-full"
              >
                <input type="hidden" name="id" value={app.id} />
                <button
                  type="submit"
                  className="w-full rounded-md bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"
                >
                  Approve &amp; affiliate
                </button>
              </ConfirmForm>

              <form
                action={decideApplicationAction}
                className="space-y-3 rounded-xl border border-navy-900/10 bg-white p-4"
              >
                <input type="hidden" name="id" value={app.id} />
                <label className="block text-sm font-medium">
                  Reason (reject / changes dono ke liye)
                </label>
                <textarea
                  name="reason"
                  required
                  minLength={10}
                  rows={3}
                  className={input}
                  placeholder="Kya kami hai ya kya chahiye..."
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="submit"
                    name="decision"
                    value="CHANGES_REQUESTED"
                    className="rounded-md bg-amber-500 px-3 py-2 text-xs font-bold text-navy-950 hover:bg-amber-400"
                  >
                    Changes request
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="REJECTED"
                    className="rounded-md bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              </form>
            </>
          ) : (
            <p className="rounded-xl border border-navy-900/10 bg-white p-4 text-sm text-navy-700/70">
              Ye application decide ho chuki hai.
              {app.reviewNote ? ` Note: ${app.reviewNote}` : ""}
              {app.code && (
                <>
                  {" "}
                  Centre:{" "}
                  <Link
                    className="underline"
                    href={`/admin/franchises/${app.id}`}
                  >
                    {app.code}
                  </Link>
                </>
              )}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
