// src/app/admin/courses/new/page.tsx
import { CourseForm } from "@/components/admin/course-form";

export default function NewCoursePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          New Course
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add a vocational course to the platform catalog.
        </p>
      </div>
      <CourseForm course={null} />
    </div>
  );
}
