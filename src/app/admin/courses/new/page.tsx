import { db } from "@/lib/infra/db";
import { CourseForm } from "@/components/admin/course-form";

export default async function NewCoursePage() {
  const categories = await db.category.findMany({
    where: { active: true },
    include: { subCategories: { where: { active: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <h1 className="text-2xl font-bold">New Course</h1>
        <p className="mt-1 text-sm text-slate-300">
          Course details aur fee components bharein. Sub-category nahi hai to inline create kar sakte hain.
        </p>
      </div>
      <CourseForm course={null} categories={categories} />
    </div>
  );
}