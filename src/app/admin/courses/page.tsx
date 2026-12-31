import Link from "next/link";
import { db } from "@/lib/infra/db";
import { Banner, StatusBadge } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string; cat?: string; q?: string }> };

export default async function AdminCourses({ searchParams }: Props) {
  const sp = await searchParams;
  const catFilter = sp.cat;
  const query = (sp.q ?? "").trim().toLowerCase();

  const courses = await db.course.findMany({
    where: {
      ...(catFilter ? { categoryId: catFilter } : {}),
      ...(query ? { title: { contains: query, mode: "insensitive" } } : {}),
    },
    include: { category: true, subCategory: true },
    orderBy: [{ title: "asc" }],
  });

  const categories = await db.category.findMany({
    where: { active: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const stats = {
    total: courses.length,
    active: courses.filter((c) => c.active).length,
    inactive: courses.filter((c) => !c.active).length,
    totalValue: courses.reduce((acc, c) => acc + c.totalFeePaise, 0),
  };

  const rs = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Course Catalog</p>
            <h1 className="mt-1 text-2xl font-bold">Courses</h1>
            <p className="text-xs text-slate-300">{stats.total} courses · {stats.active} active</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/categories" className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
              Categories
            </Link>
            <Link href="/admin/courses/new" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-sm font-bold text-slate-950 hover:brightness-105">
              + New Course
            </Link>
          </div>
        </div>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      {/* Stats cards */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Total Courses</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/30">
          <p className="text-xs text-emerald-700 dark:text-emerald-300">Active</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
          <p className="text-xs text-slate-500">Inactive</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-700 dark:text-slate-300">{stats.inactive}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-950/30">
          <p className="text-xs text-amber-700 dark:text-amber-300">Catalog Value</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 dark:text-amber-300">{rs(stats.totalValue)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <form action="/admin/courses" method="get" className="flex flex-1 items-center gap-2">
          <input
            name="q"
            type="search"
            placeholder="Search courses..."
            defaultValue={query}
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select name="cat" defaultValue={catFilter ?? ""} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type="submit" className="rounded-lg bg-[#0f2342] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173563]">Filter</button>
          {(query || catFilter) && (
            <Link href="/admin/courses" className="text-xs text-slate-600 underline dark:text-slate-400">Clear</Link>
          )}
        </form>
      </div>

      {/* Courses table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Sub-Category</th>
              <th className="px-4 py-3 text-right">Duration</th>
              <th className="px-4 py-3 text-right">Total Fee</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {courses.map((c) => (
              <tr key={c.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="px-4 py-3">
                  <Link href={`/admin/courses/${c.id}/edit`} className="font-semibold text-slate-900 underline dark:text-white">
                    {c.title}
                  </Link>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-400">{c.slug}</p>
                </td>
                <td className="px-4 py-3">{c.category?.name ?? <span className="text-slate-400">—</span>}</td>
                <td className="px-4 py-3">{c.subCategory?.name ?? <span className="text-slate-400">—</span>}</td>
                <td className="px-4 py-3 text-right font-mono">{c.durationMonths} mo</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">{rs(c.totalFeePaise)}</td>
                <td className="px-4 py-3 text-center">
                  <StatusBadge status={c.active ? "APPROVED" : "REJECTED"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/courses/${c.id}/edit`} className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {courses.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  {query || catFilter ? "Filter se match koi course nahi mila." : "Abhi koi course nahi hai."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}