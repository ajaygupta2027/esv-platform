import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { updateFranchiseAction } from "@/modules/franchise/admin.actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function EditFranchisePage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const fr = await db.franchise.findUnique({ where: { id } });
  if (!fr) notFound();

  const input = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href={`/admin/franchises/${id}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Centre
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Edit Centre: {fr.instituteName}</h1>
        <p className="text-xs text-slate-300">Code: {fr.code} · Changes audit log me record honge</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <form action={updateFranchiseAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <input type="hidden" name="id" value={fr.id} />

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Institute Name</label>
            <input name="instituteName" defaultValue={fr.instituteName} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Owner Name</label>
            <input name="ownerName" defaultValue={fr.ownerName} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Owner Email</label>
            <input name="ownerEmail" type="email" defaultValue={fr.ownerEmail} required className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Login email bhi yahi hoga. Badalne par primary user ka email bhi update hoga.</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Owner Phone</label>
            <input name="ownerPhone" maxLength={10} defaultValue={fr.ownerPhone} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">City</label>
            <input name="city" defaultValue={fr.city} required className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Address</label>
            <textarea name="address" rows={2} defaultValue={fr.address} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">State</label>
            <input name="state" defaultValue={fr.state} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Centre Code (read-only)</label>
            <input value={fr.code ?? "—"} disabled className={input + " bg-slate-100 dark:bg-slate-800 text-slate-500"} />
            <p className="mt-1 text-[11px] text-slate-500">Code immutable hai — change ke liye HQ se contact karein.</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
          <Link href={`/admin/franchises/${id}`} className="text-sm text-slate-600 hover:underline dark:text-slate-400">Cancel</Link>
          <button type="submit" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105">
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}