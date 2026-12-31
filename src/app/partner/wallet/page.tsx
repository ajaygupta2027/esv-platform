import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { getWalletSummary } from "@/modules/wallet/service";
import { getPriceConfig } from "@/modules/settings/service";
import PartnerWalletPage from "./wallet-client";

export default async function WalletPageServer() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({ where: { id: session.user.id }, select: { email: true, phone: true, franchiseId: true } })
    : null;

  const summary = user?.franchiseId ? await getWalletSummary(user.franchiseId) : null;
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
    <PartnerWalletPage
      balance={summary.wallet.balancePaise}
      isFrozen={summary.wallet.isFrozen}
      certificateFee={price?.valuePaise ?? 0}
      upiId={upi?.value}
      bankDetails={bank?.value}
      paymentNote={note?.value}
      transactions={summary.transactions}
    />
  );
}