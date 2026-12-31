import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { getWalletSummary } from "@/modules/wallet/service";
import { getPriceConfig } from "@/modules/settings/service";
import { RechargePanel } from "@/components/partner/recharge-panel";
import Link from "next/link";

export default async function PartnerWalletPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, phone: true, franchiseId: true },
    })
    : null;

  const summary = user?.franchiseId
    ? await getWalletSummary(user.franchiseId)
    : null;
  const price = await getPriceConfig();

  const upi = await db.appSetting.findUnique({ where: { key: "ADMIN_UPI_ID" } });
  const bank = await db.appSetting.findUnique({ where: { key: "ADMIN_BANK_DETAILS" } });
  const note = await db.appSetting.findUnique({ where: { key: "OFFLINE_PAYMENT_NOTE" } });

  if (!summary) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Wallet not found for your centre. Please contact support.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Prepaid Ledger
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Wallet Balance</h1>
            <p className="mt-1 font-mono text-4xl font-bold text-white">
              ₹{(summary.wallet.balancePaise / 100).toLocaleString("en-IN")}
            </p>
          </div>
          <p className="text-xs text-slate-300">
            {summary.wallet.isFrozen ? "Frozen — recharge blocked" : "Active"}{" "}
            · Certificate fee: ₹
            {((price?.valuePaise ?? 0) / 100).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Offline payment info card */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm dark:border-slate-700 dark:bg-slate-900">
        <p className="font-semibold text-slate-900 dark:text-white">
          Offline payment (UPI / Cash / Bank transfer)
        </p>
        <p className="mt-2 text-slate-700 dark:text-slate-300">
          UPI: <b className="font-mono">{upi?.value ?? "—"}</b>
        </p>
        <p className="mt-1 text-slate-700 dark:text-slate-300">
          {bank?.value ?? "Bank details contact support se lein"}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {note?.value ?? ""}
        </p>
      </div>

      <div className="flex justify-end">
        <Link href="/partner/wallet/intimate" className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110">
          + Intimate Offline Payment
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
        <RechargePanel contact={user?.phone ?? ""} email={user?.email ?? ""} />

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Ledger Transactions
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary.transactions.map((t) => (
                  <tr
                    key={t.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td
                      className={`px-4 py-3 text-xs font-semibold ${t.type === "CREDIT"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : t.type === "REVERSAL"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-slate-900 dark:text-white"
                        }`}
                    >
                      {t.type}
                      {t.refType === "MANUAL" && (
                        <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                          · offline
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {t.refId.slice(0, 14)}...
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 dark:text-white">
                      ₹{(t.amountPaise / 100).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                      ₹{(t.balanceAfterPaise / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {summary.transactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No wallet transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}