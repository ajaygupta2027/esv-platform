"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import {
  createRechargeOrderAction,
  getPaymentStatusAction,
} from "@/modules/wallet/actions";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const SLABS = [1000, 2000, 5000, 10000];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function loadRazorpay(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () =>
      reject(new Error("Failed to load Razorpay checkout. Check connection."));
    document.body.appendChild(s);
  });
}

export function RechargePanel({
  contact,
  email,
}: {
  contact: string;
  email: string;
}) {
  const router = useRouter();
  const [rupees, setRupees] = useState<number>(2000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadRazorpay().catch((e) => setError(e.message));
  }, []);

  async function pollUntilCaptured(orderId: string): Promise<boolean> {
    for (let i = 0; i < 6; i++) {
      const status = await getPaymentStatusAction(orderId);
      if (status === "CAPTURED") return true;
      await sleep(2000);
    }
    return false;
  }

  async function start() {
    setError("");
    setNotice("");
    setSuccess("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("rupees", String(rupees));
      const res = await createRechargeOrderAction(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: res.keyId,
        order_id: res.orderId,
        amount: res.amountPaise,
        currency: "INR",
        name: "EduSkillVision",
        description: "Wallet recharge",
        theme: { color: "#0b132b" },
        prefill: { contact, email },
        handler: async () => {
          const captured = await pollUntilCaptured(res.orderId);
          router.refresh();
          if (captured) {
            setSuccess(
              `₹${rupees.toLocaleString("en-IN")} credited to your wallet.`
            );
          } else {
            setNotice(
              "Payment received. Balance will update within 2-5 minutes once webhook settlement completes."
            );
          }
        },
        modal: {
          ondismiss: () =>
            setNotice(
              "Checkout closed before completion. Wallets are credited only after capture."
            ),
        },
      });
      rzp.open();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to launch Razorpay checkout."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950">
          <CreditCard className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Wallet Recharge
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select a slab or enter a custom INR amount.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-200"
        >
          {notice}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          {success}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {SLABS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setRupees(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              rupees === s
                ? "bg-gradient-to-r from-[#0b132b] to-indigo-700 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            ₹{s.toLocaleString("en-IN")}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <div>
          <label
            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            htmlFor="custom"
          >
            Amount (₹500 – ₹2,00,000)
          </label>
          <input
            id="custom"
            type="number"
            min={500}
            max={200000}
            value={rupees}
            onChange={(e) => setRupees(Number(e.target.value))}
            className="mt-1.5 w-44 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:brightness-105 disabled:opacity-60"
        >
          {busy ? "Opening checkout..." : "Pay with Razorpay"}
        </button>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <ShieldCheck className="h-4 w-4 text-emerald-500" />
        UPI, cards, and netbanking supported. Credits apply strictly on captured
        payments.
      </p>
    </section>
  );
}
