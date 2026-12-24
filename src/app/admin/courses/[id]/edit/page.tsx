// src/app/admin/courses/[id]/edit/page.tsx
import { notFound } from "next/navigation";
import { getCourse } from "@/modules/course/service";
import { CourseForm } from "@/components/admin/course-form";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function EditCoursePage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const course = await getCourse(id);
  if (!course) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Edit Course: {course.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Update metadata or toggle public catalog visibility.
        </p>
      </div>
      <CourseForm course={course} error={sp.error} />
    </div>
  );
}
