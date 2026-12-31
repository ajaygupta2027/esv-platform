import Link from "next/link";
import { db } from "@/lib/infra/db";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { publicUrl } from "@/lib/infra/storage";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminCategoriesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const categories = await db.category.findMany({
    include: {
      subCategories: {
        include: { courses: { where: { active: true } } },
        orderBy: { order: "asc" },
      },
      _count: { select: { courses: true } },
    },
    orderBy: { order: "asc" },
  });

  const totalCourses = categories.reduce((acc, c) => acc + c._count.courses, 0);
  const totalSubs = categories.reduce((acc, c) => acc + c.subCategories.length, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Catalog Management</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Categories & Courses</h1>
          <Link href="/admin/categories/new" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-sm font-bold text-slate-950 hover:brightness-105">
            + New Category
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-300">
          {categories.length} categories · {totalSubs} sub-categories · {totalCourses} courses
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="space-y-4">
        {categories.map((cat) => (
          <section key={cat.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {cat.imageKey && publicUrl(cat.imageKey) && (
                  <img src={publicUrl(cat.imageKey)!} alt={cat.name} className="h-12 w-12 rounded-xl object-cover" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{cat.name}</h2>
                    <StatusBadge status={cat.active ? "APPROVED" : "REJECTED"} />
                  </div>
                  {cat.description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{cat.description}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {cat.subCategories.length} sub-categories · {cat._count.courses} courses
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/categories/${cat.id}/edit`} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">
                  Manage
                </Link>
              </div>
            </div>

            {cat.subCategories.length > 0 && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">Sub-Categories</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {cat.subCategories.map((sub) => (
                    <span key={sub.id} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm dark:bg-slate-700 dark:text-slate-200">
                      {sub.name} <span className="text-slate-400">({sub.courses.length})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}

        {categories.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-slate-600 dark:text-slate-400">Koi category nahi hai. Pehli category banayein.</p>
            <Link href="/admin/categories/new" className="mt-3 inline-block rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400">
              + Create Category
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}