import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/infra/db";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Computer, beauty & salon, baking, plumbing, tailoring, electrician aur IT courses EduSkillVision affiliated centres par.",
};

type Props = { searchParams: Promise<{ cat?: string }> };

export default async function CoursesPage({ searchParams }: Props) {
  const { cat } = await searchParams;
  const [courses, allCategories] = await Promise.all([
    db.course.findMany({
      where: { active: true, ...(cat ? { category: cat.toUpperCase() } : {}) },
      orderBy: [{ category: "asc" }, { title: "asc" }],
    }),
    db.course.groupBy({ by: ["category"], where: { active: true } }),
  ]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">
        Courses at affiliated centres
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-navy-700/80">
        Ye courses ESV affiliated institutes me chalte hain. Course complete
        karne par certificate ESV platform se issue hota hai aur online verify
        hota hai. Apne sheher ke centre ke liye contact karein.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/courses"
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            !cat
              ? "bg-navy-900 text-white"
              : "border border-navy-900/20 text-navy-700"
          }`}
        >
          All
        </Link>
        {allCategories.map((c) => (
          <Link
            key={c.category}
            href={`/courses?cat=${c.category}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              cat?.toUpperCase() === c.category
                ? "bg-navy-900 text-white"
                : "border border-navy-900/20 text-navy-700"
            }`}
          >
            {c.category}
          </Link>
        ))}
      </div>

      {courses.length === 0 ? (
        <p className="mt-10 rounded-xl border border-navy-900/10 bg-white p-6 text-sm text-navy-700/70">
          Is category me abhi koi course list nahi hai. Naye courses jald add
          honge.
        </p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-navy-900/10 bg-white p-6 transition hover:shadow-md"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                {c.category}
              </p>
              <p className="mt-2 font-display text-lg font-bold text-navy-900">
                {c.title}
              </p>
              <p className="mt-2 text-sm text-navy-700/70">
                Duration: {c.durationMonths} months
              </p>
              <p className="mt-1 text-sm text-navy-700/70">
                Certificate: ESV verified
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-10 rounded-xl bg-navy-950 p-6 text-white">
        <p className="font-display text-lg font-bold text-gold-300">
          Apna institute chalate hain?
        </p>
        <p className="mt-1 text-sm text-white/75">
          In courses ko ESV centre ke roop me chalayein aur certificates ESV se
          issue karein.
        </p>
        <Link
          href="/franchise/apply"
          className="mt-4 inline-block rounded-md bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-300"
        >
          Franchise apply karein
        </Link>
      </div>
    </main>
  );
}
