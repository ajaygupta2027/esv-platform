import { notFound } from "next/navigation";
import { db } from "@/lib/infra/db";
import { CourseForm } from "@/components/admin/course-form";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function EditCoursePage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const course = await db.course.findUnique({ where: { id } });
  if (!course) notFound();

  const categories = await db.category.findMany({
    where: { active: true },
    include: { subCategories: { where: { active: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <h1 className="text-2xl font-bold">Edit Course</h1>
        <p className="mt-1 text-sm text-slate-300">Slug: {course.slug}</p>
      </div>
      <CourseForm course={course} categories={categories} error={sp.error} />
    </div>
  );
}