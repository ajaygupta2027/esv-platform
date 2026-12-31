// src/app/partner/students/page.tsx
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { listStudents } from "@/modules/enrollment/service";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PartnerStudents({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();
  const me = session?.user?.id
    ? await db.user.findUnique({
      where: { id: session.user.id },
      select: { franchiseId: true },
    })
    : null;
  const students = me?.franchiseId
    ? await listStudents(me.franchiseId)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Roster
          </p>
          <h1 className="mt-1 text-2xl font-bold">Students &amp; Enrollments</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/partner/students/import"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <Upload className="h-4 w-4" /> CSV Import
          </Link>
          <Link
            href="/partner/students/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" /> New Student
          </Link>
        </div>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Mobile</th>
                <th className="px-6 py-3.5">Enrollments</th>
                <th className="px-6 py-3.5">Actions</th>
                <th className="px-6 py-3.5 text-right">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.map((s) => (
                <tr
                  key={s.id}
                  className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {s.name}
                    {s.fatherName ? (
                      <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                        s/o {s.fatherName}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {s.phone ?? "-"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                    {s._count.enrollments}
                  </td>
                  <td className="px-4 py-2">
                    <Link className="text-xs underline text-indigo-600 dark:text-amber-400" href={`/partner/students/${s.id}/edit`}>edit</Link>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                    {new Date(s.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No students yet. Add one manually or import a CSV file.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
