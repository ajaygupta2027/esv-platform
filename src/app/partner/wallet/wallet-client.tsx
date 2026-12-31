"use client";

import { useState } from "react";
import Link from "next/link";
import { Wallet, ArrowRight, CreditCard, Building2, Smartphone } from "lucide-react";
import { RechargePanel } from "@/components/partner/recharge-panel";
import { IntimationForm } from "@/components/partner/intimation-form";

type Props = {
  balance: number;
  isFrozen: boolean;
  certificateFee: number;
  upiId?: string | null;
  bankDetails?: string | null;
  paymentNote?: string | null;
  transactions: Array<{
    id: string;
    createdAt: Date;
    type: string;
    refType: string;
    refId: string;
    amountPaise: number;
    balanceAfterPaise: number;
  }>;
};

export default function PartnerWalletPage({
  balance,
  isFrozen,
  certificateFee,
  upiId,
  bankDetails,
  paymentNote,
  transactions,
}: Props) {
  const [activeTab, setActiveTab] = useState<"online" | "offline">("online");

  const rs = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-6">
      {/* Balance Card */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Prepaid Ledger</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Wallet Balance</h1>
            <p className="mt-1 font-mono text-4xl font-bold text-white">{rs(balance)}</p>
          </div>
          <p className="text-xs text-slate-300">
            {isFrozen ? "Frozen — recharge blocked" : "Active"} · Course fee: {rs(certificateFee)}
          </p>
        </div>
      </div>

      {isFrozen && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200">
          Your centre is currently suspended. Wallet recharges are paused until support reactivates your account.
        </div>
      )}

      {/* Payment Method Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("online")}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold transition ${
              activeTab === "online"
                ? "border-b-2 border-amber-500 text-amber-600 dark:text-amber-400"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            <CreditCard className="h-4 w-4" />
            Recharge Online (Razorpay)
          </button>
          <button
            onClick={() => setActiveTab("offline")}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold transition ${
              activeTab === "offline"
                ? "border-b-2 border-amber-500 text-amber-600 dark:text-amber-400"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Offline Payment (UPI/Bank/Cash)
          </button>
        </div>

        <div className="p-6">
          {activeTab === "online" ? (
            <div>
              <div className="mb-4 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30">
                <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">Instant Credit via Razorpay</p>
                <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
                  UPI, Cards, Netbanking — payment capture hone par turant wallet credit.
                </p>
              </div>
              <RechargePanel contact="" email="" />
            </div>
          ) : (
            <div>
              <div className="mb-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Manual Payment — Admin Approval Required</p>
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  Pehle payment karein, phir yahan UTR/details submit karein. Admin 1 working day me approve karega.
                </p>
              </div>

              <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Payment Details</p>
                <div className="mt-2 space-y-1 text-sm">
                  <p className="text-slate-700 dark:text-slate-300">
                    <Smartphone className="mr-1 inline h-3.5 w-3.5" /> <b>UPI:</b> <span className="font-mono">{upiId ?? "—"}</span>
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">
                    <Building2 className="mr-1 inline h-3.5 w-3.5" /> <b>Bank:</b> {bankDetails ?? "Contact support"}
                  </p>
                  {paymentNote && <p className="text-xs text-slate-500 dark:text-slate-400">{paymentNote}</p>}
                </div>
              </div>

              <IntimationForm />
            </div>
          )}
        </div>
      </div>

      {/* Ledger Transactions */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Ledger Transactions</h2>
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
              {transactions.map((t) => (
                <tr key={t.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {new Date(t.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className={`px-4 py-3 text-xs font-semibold ${
                    t.type === "CREDIT" ? "text-emerald-600 dark:text-emerald-400" :
                    t.type === "REVERSAL" ? "text-amber-600 dark:text-amber-400" :
                    "text-slate-900 dark:text-white"
                  }`}>
                    {t.type}
                    {t.refType === "MANUAL" && <span className="ml-1 text-[10px] text-slate-500">· offline</span>}
                    {t.refType === "COURSE_FEE" && <span className="ml-1 text-[10px] text-indigo-500">· course</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{t.refId.slice(0, 14)}...</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 dark:text-white">{rs(t.amountPaise)}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 dark:text-slate-400">{rs(t.balanceAfterPaise)}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No wallet transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}