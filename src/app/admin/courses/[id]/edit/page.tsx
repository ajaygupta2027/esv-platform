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
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Course edit: {course.title}
      </h1>
      <div className="mt-4">
        <CourseForm course={course} error={sp.error} />
      </div>
    </>
  );
}
