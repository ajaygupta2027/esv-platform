"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  useEffect(() => {
    // server action success par redirect ho chuka hota hai; yahan kuch nahi
  }, [router]);

  return (
    <form
      action={saveCourseAction}
      className="max-w-xl space-y-4 rounded-xl border border-navy-900/10 bg-white p-6"
    >
      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {course && <input type="hidden" name="id" value={course.id} />}
      <div>
        <label className="text-sm font-medium">Course title</label>
        <input
          name="title"
          required
          defaultValue={course?.title}
          className={input}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Category</label>
          <input
            name="category"
            required
            defaultValue={course?.category}
            placeholder="COMPUTER / BEAUTY / TRADE..."
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium">Duration (months)</label>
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
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={course.active}
            className="accent-navy-900"
          />{" "}
          Active (public site par dikhe)
        </label>
      )}
      <button
        type="submit"
        className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-700"
      >
        Save
      </button>
    </form>
  );
}
