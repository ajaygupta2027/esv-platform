import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/infra/db";

export const metadata: Metadata = {
  title: "Courses",
  description: "Computer, beauty, mehandi, baking, electrician, plumbing, tailoring aur IT courses — EduSkillVision affiliated centres par.",
};

type Props = { searchParams: Promise<{ cat?: string; sub?: string }> };

export default async function CoursesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const catSlug = sp.cat;
  const subSlug = sp.sub;

  const categories = await db.category.findMany({
    where: { active: true },
    include: {
      subCategories: {
        where: { active: true },
        include: {
          courses: {
            where: {
              active: true,
              ...(subSlug ? { subCategory: { slug: subSlug } } : {}),
              ...(catSlug ? { category: { slug: catSlug } } : {}),
            },
            orderBy: { title: "asc" },
          },
        },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });

  const rs = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">Courses at affiliated centres</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-navy-700/80">
        Ye courses ESV affiliated institutes me chalte hain. Course complete karne par certificate
        ESV platform se issue hota hai aur online verify hota hai.
      </p>

      {/* Category filter chips */}
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/courses" className={`rounded-full px-3 py-1 text-xs font-semibold ${!catSlug ? "bg-navy-900 text-white" : "border border-navy-900/20 text-navy-700"}`}>
          All
        </Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/courses?cat=${c.slug}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${catSlug === c.slug ? "bg-navy-900 text-white" : "border border-navy-900/20 text-navy-700"}`}>
            {c.name}
          </Link>
        ))}
      </div>

      {/* Category sections */}
      <div className="mt-8 space-y-10">
        {categories.map((cat) => {
          const visibleSubs = cat.subCategories.filter((s) => s.courses.length > 0);
          if (visibleSubs.length === 0) return null;
          return (
            <section key={cat.id}>
              <div className="flex items-center gap-3">
                <h2 className="font-display text-2xl font-bold text-navy-900">{cat.name}</h2>
                {cat.description && <p className="text-xs text-navy-700/60">— {cat.description}</p>}
              </div>
              {visibleSubs.map((sub) => (
                <div key={sub.id} className="mt-4">
                  <h3 className="text-sm font-semibold text-navy-700/80">{sub.name}</h3>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {sub.courses.map((c) => (
                      <div key={c.id} className="rounded-xl border border-navy-900/10 bg-white p-5 transition hover:shadow-md">
                        <p className="font-display text-base font-bold text-navy-900">{c.title}</p>
                        <p className="mt-1 text-xs text-navy-700/70">Duration: {c.durationMonths} months</p>
                        <p className="mt-1 text-xs font-semibold text-gold-600">Total: {rs(c.totalFeePaise)}</p>
                        <p className="mt-1 text-[10px] text-navy-700/50">Certificate: ESV verified</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>

      {categories.every((c) => c.subCategories.every((s) => s.courses.length === 0)) && (
        <p className="mt-10 rounded-xl border border-navy-900/10 bg-white p-6 text-sm text-navy-700/70">
          Is filter me abhi koi course nahi hai.
        </p>
      )}

      <div className="mt-10 rounded-xl bg-navy-950 p-6 text-white">
        <p className="font-display text-lg font-bold text-gold-300">Apna institute chalate hain?</p>
        <p className="mt-1 text-sm text-white/75">In courses ko ESV centre ke roop me chalayein.</p>
        <Link href="/franchise/apply" className="mt-4 inline-block rounded-md bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-300">
          Franchise apply karein
        </Link>
      </div>
    </main>
  );
}