"use client";

import { saveCourseAction } from "@/modules/course/admin.actions";

type Course = {
  id: string;
  title: string;
  category: string;
  durationMonths: number;
  active: boolean;
} | null;

export function CourseForm({
  course,
  error,
}: {
  course: Course;
  error?: string | null;
}) {
  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <form
      action={saveCourseAction}
      className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {course && <input type="hidden" name="id" value={course.id} />}

      <div>
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Course Title
        </label>
        <input
          name="title"
          required
          defaultValue={course?.title}
          className={input}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Category
          </label>
          <input
            name="category"
            required
            defaultValue={course?.category}
            placeholder="COMPUTER, BEAUTY, TRADE"
            className={input}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Duration (months)
          </label>
          <input
            name="durationMonths"
            type="number"
            min={1}
            max={36}
            required
            defaultValue={course?.durationMonths ?? 3}
            className={input}
          />
        </div>
      </div>

      {course && (
        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            name="active"
            defaultChecked={course.active}
            className="h-4 w-4 accent-amber-500"
          />
          Active on public catalog
        </label>
      )}

      <button
        type="submit"
        className="rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
      >
        Save Course
      </button>
    </form>
  );
}
