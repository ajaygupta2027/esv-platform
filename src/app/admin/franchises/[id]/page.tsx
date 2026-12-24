// src/app/admin/franchises/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFranchiseDetail } from "@/modules/franchise/service";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { setFranchiseFrozenAction } from "@/modules/franchise/admin.actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function FranchiseDetail({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const fr = await getFranchiseDetail(id);
  if (!fr) notFound();

  return (
    <>
      <Link href="/admin/franchises" className="text-sm text-navy-700 underline">
        ← Centres
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {fr.instituteName}
        </h1>
        <StatusBadge status={fr.status} />
        <span className="font-mono text-xs text-navy-700/60">{fr.code}</span>
      </div>
      <Banner ok={sp.ok} error={sp.error} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
          <h2 className="font-semibold text-navy-900">Wallet</h2>
          {fr.wallet ? (
            <>
              <p className="mt-2 font-display text-3xl font-bold text-navy-900">
                ₹{(fr.wallet.balancePaise / 100).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-navy-700/60">
                {fr.wallet.isFrozen
                  ? "FROZEN — issuance blocked"
                  : "Active"}
              </p>
              <ul className="mt-4 space-y-2 text-xs">
                {fr.wallet.transactions.map((t) => (
                  <li
                    key={t.id}
                    className="flex justify-between border-b border-navy-900/5 pb-1"
                  >
                    <span>
                      {t.type} {t.refType}
                    </span>
                    <span className="font-mono">
                      {(t.amountPaise / 100).toFixed(2)}
                    </span>
                  </li>
                ))}
                {fr.wallet.transactions.length === 0 && (
                  <li className="text-navy-700/60">Abhi koi transaction nahi.</li>
                )}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-navy-700/60">Wallet nahi mila.</p>
          )}
        </section>

        <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
          <h2 className="font-semibold text-navy-900">Counts</h2>
          <ul className="mt-3 space-y-1">
            <li>Students: {fr._count.students}</li>
            <li>Enrollments: {fr._count.enrollments}</li>
            <li>Certificates: {fr._count.certificates}</li>
          </ul>
          <p className="mt-4 text-xs text-navy-700/60">
            Owner: {fr.ownerName} · {fr.ownerPhone}
          </p>
        </section>

        <section className="rounded-xl border border-navy-900/10 bg-white p-6 text-sm">
          <h2 className="font-semibold text-navy-900">Control</h2>
          {fr.status === "APPROVED" ? (
            <ConfirmForm
              message="SUSPEND: wallet freeze ho jayega aur certificate generation ruk jayegi. Confirm?"
              action={setFranchiseFrozenAction}
              className="mt-3"
            >
              <input type="hidden" name="id" value={fr.id} />
              <input type="hidden" name="freeze" value="1" />
              <button
                type="submit"
                className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
              >
                Suspend centre
              </button>
            </ConfirmForm>
          ) : fr.status === "SUSPENDED" ? (
            <ConfirmForm
              message="Centre reactivate karein?"
              action={setFranchiseFrozenAction}
              className="mt-3"
            >
              <input type="hidden" name="id" value={fr.id} />
              <input type="hidden" name="freeze" value="0" />
              <button
                type="submit"
                className="w-full rounded-md bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700"
              >
                Reactivate
              </button>
            </ConfirmForm>
          ) : (
            <p className="mt-3 text-navy-700/60">
              Control sirf approved/suspended centres ke liye.
            </p>
          )}
          <p className="mt-3 text-xs text-navy-700/60">
            Suspend sirf Super Admin kar sakta hai.
          </p>
        </section>
      </div>
    </>
  );
}
