import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, XCircle, Clock } from "lucide-react";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { approveIntimationAction, rejectIntimationAction } from "@/modules/payment/admin.actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function FranchiseIntimationsPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const fr = await db.franchise.findUnique({ where: { id } });
  if (!fr) notFound();

  const intimations = await db.paymentIntimation.findMany({
    where: { franchiseId: id },
    orderBy: { createdAt: "desc" },
  });

  const pending = intimations.filter((i) => i.status === "PENDING");
  const processed = intimations.filter((i) => i.status !== "PENDING");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href={`/admin/franchises/${id}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Centre
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Payment Intimations: {fr.instituteName}</h1>
        <p className="text-xs text-slate-300">{fr.code} · {pending.length} pending</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      {pending.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 dark:border-amber-500/30 dark:bg-amber-950/20">
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-900 dark:text-amber-200">
            <Clock className="h-4 w-4" /> Pending Approvals ({pending.length})
          </h2>
          <div className="mt-4 space-y-3">
            {pending.map((p) => (
              <div key={p.id} className="rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-500/30 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900 dark:text-white">₹{(p.amountPaise / 100).toLocaleString("en-IN")}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{p.method} · UTR: <span className="font-mono">{p.utr}</span></p>
                    {p.paidOn && <p className="text-xs text-slate-500">Paid on: {new Date(p.paidOn).toLocaleDateString("en-IN")}</p>}
                    <p className="text-xs text-slate-500">Submitted: {new Date(p.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                  <div className="flex gap-2">
                    <ConfirmForm message={`₹${(p.amountPaise / 100).toLocaleString("en-IN")} wallet me credit kar dein?`} action={approveIntimationAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="franchiseId" value={id} />
                      <button className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Credit
                      </button>
                    </ConfirmForm>
                    <form action={rejectIntimationAction} className="inline" onSubmit={(e) => { if (!confirm("Reason ke saath reject karein?")) e.preventDefault(); }}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="franchiseId" value={id} />
                      <input type="hidden" name="reason" value="Admin rejection" />
                      <button className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500">
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">History ({processed.length})</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Method</th><th className="px-3 py-2">UTR</th><th className="px-3 py-2">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {processed.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2 text-xs">{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-3 py-2 font-mono">₹{(p.amountPaise / 100).toFixed(2)}</td>
                  <td className="px-3 py-2">{p.method}</td>
                  <td className="px-3 py-2 font-mono text-xs">{p.utr}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      p.status === "APPROVED" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                      "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                    }`}>{p.status}</span>
                  </td>
                </tr>
              ))}
              {processed.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-sm text-slate-500">No history yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}