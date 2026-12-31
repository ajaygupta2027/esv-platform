import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { updateStudentAction } from "@/modules/enrollment/actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function EditStudentPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const student = await db.student.findUnique({ where: { id } });
  if (!student) notFound();

  const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href="/partner/students" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Students
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Edit Student: {student.name}</h1>
        <p className="text-xs text-slate-300">Email add karne se student OTP login kar sakega.</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <form action={updateStudentAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <input type="hidden" name="studentId" value={student.id} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Student Name</label>
            <input name="name" defaultValue={student.name} required className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Father Name</label>
            <input name="fatherName" defaultValue={student.fatherName ?? ""} className={input} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mobile (OTP login ke liye zaroori)</label>
            <input name="phone" maxLength={10} defaultValue={student.phone ?? ""} className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Franchise ke andar unique hona chahiye.</p>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email (OTP login alternate)</label>
            <input name="email" type="email" defaultValue={student.email ?? ""} className={input} />
            <p className="mt-1 text-[11px] text-slate-500">Email add karne se student email par bhi OTP receive kar sakta hai.</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
          <Link href="/partner/students" className="text-sm text-slate-600 hover:underline dark:text-slate-400">Cancel</Link>
          <button type="submit" className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110">
            Save Student
          </button>
        </div>
      </form>
    </div>
  );
}