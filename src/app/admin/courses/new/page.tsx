// src/app/admin/courses/new/page.tsx
import { CourseForm } from "@/components/admin/course-form";

export default function NewCoursePage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Naya course
      </h1>
      <div className="mt-4">
        <CourseForm course={null} />
      </div>
    </>
  );
}
