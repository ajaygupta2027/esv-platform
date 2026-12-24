// src/app/admin/courses/page.tsx
import Link from "next/link";
import { listCourses } from "@/modules/course/service";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminCourses({ searchParams }: Props) {
  const sp = await searchParams;
  const courses = await listCourses();

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          Courses
        </h1>
        <Link
          href="/admin/courses/new"
          className="rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
        >
          + Naya course
        </Link>
      </div>
      <Banner ok={sp.ok} error={sp.error} />
      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Category</th>
              <th className="px-4 py-2">Months</th>
              <th className="px-4 py-2">Active</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-semibold text-navy-900">
                  {c.title}
                </td>
                <td className="px-4 py-2">{c.category}</td>
                <td className="px-4 py-2">{c.durationMonths}</td>
                <td className="px-4 py-2">{c.active ? "Yes" : "-"}</td>
                <td className="px-4 py-2">
                  <Link
                    className="text-xs underline"
                    href={`/admin/courses/${c.id}/edit`}
                  >
                    edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
