import { db } from "@/lib/infra/db";
import { EnrollmentForm } from "@/components/partner/enrollment-form";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NewStudentPage({ searchParams }: Props) {
  const sp = await searchParams;
  const categories = await db.category.findMany({
    where: { active: true },
    include: {
      subCategories: {
        where: { active: true },
        include: {
          courses: { where: { active: true } },
        },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });
  const sessions = ["2026-JAN", "2026-JUL", "2027-JAN", "2027-JUL"];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <h1 className="text-2xl font-bold">New Student Enrollment</h1>
        <p className="mt-1 text-sm text-slate-300">5-step form: Personal → Education → Course → Fee → Review</p>
      </div>
      <EnrollmentForm categories={categories} sessions={sessions} error={sp.error} />
    </div>
  );
}