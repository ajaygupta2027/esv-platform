"use client";

import { createEnrollmentAction } from "@/modules/enrollment/actions";

type CourseOpt = { slug: string; title: string; durationMonths: number };

export function EnrollmentForm({
  courses,
  error,
}: {
  courses: CourseOpt[];
  error?: string | null;
}) {
  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <form
      action={createEnrollmentAction}
      className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Student Name
          </label>
          <input name="studentName" required className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Father&apos;s Name
          </label>
          <input name="fatherName" className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Mobile (for student portal login)
          </label>
          <input name="phone" maxLength={10} className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Email
          </label>
          <input name="email" type="email" className={input} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Course
          </label>
          <select name="courseSlug" required className={input}>
            <option value="">Select a course</option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Grade
          </label>
          <input name="grade" placeholder="A+" className={input} />
        </div>
      </div>
      <button
        type="submit"
        className="rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
      >
        Save Enrollment
      </button>
    </form>
  );
}
