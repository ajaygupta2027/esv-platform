import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/infra/db";
import { submitIntimationAction, type IntimationState } from "@/modules/payment/partner.actions";
import { IntimationForm } from "@/components/partner/intimation-form";

export default async function PartnerIntimatePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href="/partner/wallet" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Wallet
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Submit Payment Intimation</h1>
        <p className="text-xs text-slate-300">UPI/Cash/Bank transfer kiya hai? Yahan details submit karein — admin approve karega aur wallet credit hoga.</p>
      </div>
      <IntimationForm />
    </div>
  );
}