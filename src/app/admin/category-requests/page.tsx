import Link from "next/link";
import { db } from "@/lib/infra/db";
import { Banner, TestBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { approveCategoryRequestAction, rejectCategoryRequestAction } from "@/modules/franchise/admin.actions";
import { CheckCircle2, XCircle, Inbox } from "lucide-react";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function CategoryRequestsPage({ searchParams }: Props) {
  const sp = await searchParams;

  // ✅ Exclude test accounts
  const requests = await db.franchiseCategoryRequest.findMany({
    where: {
      status: "PENDING",
      franchise: { isTestAccount: false },
    },
    include: {
      franchise: { select: { code: true, instituteName: true, ownerEmail: true, isTestAccount: true } },
      category: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Stats
  const [pending, approved, rejected] = await Promise.all([
    db.franchiseCategoryRequest.count({ where: { status: "PENDING", franchise: { isTestAccount: false } } }),
    db.franchiseCategoryRequest.count({ where: { status: "APPROVED", franchise: { isTestAccount: false } } }),
    db.franchiseCategoryRequest.count({ where: { status: "REJECTED", franchise: { isTestAccount: false } } }),
  ]);

  const stats = [
    { label: "Pending", value: pending, color: "amber" },
    { label: "Approved", value: approved, color: "emerald" },
    { label: "Rejected", value: rejected, color: "rose" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
            <Inbox className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Category Addition Requests</h1>
            <p className="mt-1 text-sm text-slate-300">Franchises jo nayi category add karna chahte hain</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, color }) => (
          <div key={label} className={`rounded-xl border-2 border-${color}-200 bg-${color}-50 p-4 dark:border-${color}-500/30 dark:bg-${color}-950/20`}>
            <p className={`text-xs font-semibold uppercase tracking-wider text-${color}-700 dark:text-${color}-300`}>{label}</p>
            <p className={`mt-1 font-display text-2xl font-bold text-${color}-900 dark:text-${color}-100`}>{value}</p>
          </div>
        ))}
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      {requests.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Koi pending request nahi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-500/30 dark:bg-amber-950/20">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">{r.franchise.instituteName}</p>
                    {r.franchise.isTestAccount && <TestBadge />}
                  </div>
                  <p className="font-mono text-xs text-slate-500">{r.franchise.code} · {r.franchise.ownerEmail}</p>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                    Requesting category: <b>{r.category.name}</b>
                  </p>
                  <p className="text-xs text-slate-500">Fee: ₹{(r.feePaise / 100).toLocaleString("en-IN")} · Requested: {new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
                </div>
                <div className="flex gap-2">
                  <ConfirmForm message={`₹${(r.feePaise / 100).toLocaleString("en-IN")} deduct karke "${r.category.name}" category add karein?`} action={approveCategoryRequestAction}>
                    <input type="hidden" name="requestId" value={r.id} />
                    <button className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Deduct
                    </button>
                  </ConfirmForm>
                  <ConfirmForm message={`"${r.category.name}" request reject karein?`} action={rejectCategoryRequestAction}>
                    <input type="hidden" name="requestId" value={r.id} />
                    <button className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </ConfirmForm>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}