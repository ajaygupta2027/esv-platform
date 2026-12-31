import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createCategoryAction } from "@/modules/category/admin.actions";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function NewCategoryPage({ searchParams }: Props) {
  const sp = await searchParams;
  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href="/admin/categories" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Categories
        </Link>
        <h1 className="mt-2 text-2xl font-bold">New Category</h1>
        <p className="text-xs text-slate-300">Main category banayein (jaise Computer, Beauty, Mehandi)</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <form action={createCategoryAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category Name *</label>
            <input name="name" required placeholder="e.g. Computer, Beauty, Mehandi" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Description</label>
            <textarea name="description" rows={2} placeholder="Short description for public display" className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Icon (lucide icon name)</label>
            <input name="icon" placeholder="e.g. Monitor, Heart, Code" className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Lucide icon name ya emoji</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Display Order</label>
            <input name="order" type="number" defaultValue={0} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category Image (optional, max 2MB)</label>
            <input name="image" type="file" accept="image/png,image/jpeg,image/svg+xml" className="mt-1.5 block text-sm" />
            <p className="mt-1 text-[11px] text-slate-500">Public courses page par dikhegi</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
          <Link href="/admin/categories" className="text-sm text-slate-600 hover:underline dark:text-slate-400">Cancel</Link>
          <button type="submit" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105">
            Create Category
          </button>
        </div>
      </form>
    </div>
  );
}