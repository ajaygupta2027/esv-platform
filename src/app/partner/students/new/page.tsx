import { db } from "@/lib/infra/db";
import { auth } from "@/modules/auth/auth";
import { EnrollmentForm } from "@/components/partner/enrollment-form";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NewStudentPage({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({ where: { id: session.user.id }, select: { franchiseId: true } })
    : null;

  const franchise = user?.franchiseId
    ? await db.franchise.findUnique({
        where: { id: user.franchiseId },
        select: { registeredCategories: true },
      })
    : null;

  const registeredCatIds = (franchise?.registeredCategories as string[]) ?? [];

  // Sirf registered categories + unke courses
  const categories = await db.category.findMany({
    where: {
      active: true,
      ...(registeredCatIds.length > 0 ? { id: { in: registeredCatIds } } : {}),
    },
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
        <p className="mt-1 text-sm text-slate-300">
          Sirf aapke registered categories ke courses yahan dikhenge.
          {registeredCatIds.length === 0 && " (Aapka centre abhi kisi category ke liye registered nahi hai — admin se contact karein.)"}
        </p>
      </div>
      <EnrollmentForm categories={categories} sessions={sessions} error={sp.error} />
    </div>
  );
}