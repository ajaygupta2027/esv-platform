// src/app/admin/courses/page.tsx
import Link from "next/link";
import { Plus } from "lucide-react";
import { listCourses } from "@/modules/course/service";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminCourses({ searchParams }: Props) {
  const sp = await searchParams;
  const courses = await listCourses();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Curriculum
          </p>
          <h1 className="mt-1 text-2xl font-bold">Courses Catalog</h1>
        </div>
        <Link
          href="/admin/courses/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" /> New Course
        </Link>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Title</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Duration</th>
                <th className="px-6 py-3.5">Active</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((c) => (
                <tr
                  key={c.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {c.title}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                    {c.category}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {c.durationMonths} mo
                  </td>
                  <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                    {c.active ? "Yes" : "No"}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400"
                      href={`/admin/courses/${c.id}/edit`}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
