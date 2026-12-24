// src/app/partner/students/new/page.tsx
import { db } from "@/lib/infra/db";
import { EnrollmentForm } from "@/components/partner/enrollment-form";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NewStudentPage({ searchParams }: Props) {
  const courses = await db.course.findMany({
    where: { active: true },
    select: { slug: true, title: true, durationMonths: true },
  });
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          New Student &amp; Enrollment
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Create a learner record and assign an active course.
        </p>
      </div>
      <EnrollmentForm courses={courses} error={sp.error} />
    </div>
  );
}
