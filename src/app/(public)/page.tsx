import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/infra/db";
import { TrustBar } from "@/components/public/trust-bar";
import { VerifyForm } from "@/components/public/verify-form";

export const metadata: Metadata = {
  title: "EduSkillVision - Franchise & verifiable skill certificates",
  description:
    "EduSkillVision affiliates computer academies, coaching centres and vocational institutes across India, and issues course certificates that anyone can verify online. ISO 9001:2015 certified, MSME registered.",
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "EduSkillVision",
  legalName: "EduSkillVision Education Pvt. Ltd.",
  url: "https://eduskillvision.com",
  email: "info@eduskillvision.com",
  telephone: "+91-8463065317",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Flat 04, Near Sai Mandir, Gandhinagar",
    addressLocality: "Ambikapur",
    addressRegion: "Chhattisgarh",
    postalCode: "497001",
    addressCountry: "IN",
  },
};

export default async function HomePage() {
  const [courses, accreditations] = await Promise.all([
    db.course.findMany({
      where: { active: true },
      select: { category: true, title: true, durationMonths: true },
    }),
    db.accreditation.findMany({
      where: { showOnCert: true },
      orderBy: { order: "asc" },
      select: { name: true },
    }),
  ]);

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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      {/* Hero */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">
            Empowering skills, shaping futures
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight md:text-5xl">
            Har course certificate, jo koi bhi online verify kar sake.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-white/75">
            EduSkillVision computer academies, coaching centres, beauty &amp;
            salon, baking, plumbing, tailoring aur electrician institutes ko
            affiliate karta hai. Affiliated centres apne students ke certificates
            ESV platform se issue karte hain - aur har certificate par diye gaye
            code ya QR se uski authenticity seconds me check hoti hai.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/franchise/apply"
              className="rounded-md bg-gold-500 px-5 py-3 text-sm font-bold text-navy-950 hover:bg-gold-300"
            >
              Franchise ke liye apply karein
            </Link>
            <Link
              href="/courses"
              className="rounded-md border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Courses dekhein
            </Link>
          </div>
          <div className="mt-10 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
            <p className="mb-2 text-sm font-semibold text-gold-300">
              Certificate verify karein
            </p>
            <VerifyForm compact />
          </div>
        </div>
      </section>

      <TrustBar />

      {/* Facts */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-navy-900/10 bg-white p-6">
            <p className="font-display text-3xl font-bold text-navy-900">
              {categories.length}+
            </p>
            <p className="mt-1 text-sm text-navy-700/80">
              course categories - computer se lekar electrician tak
            </p>
          </div>
          <div className="rounded-xl border border-navy-900/10 bg-white p-6">
            <p className="font-display text-3xl font-bold text-navy-900">
              100%
            </p>
            <p className="mt-1 text-sm text-navy-700/80">
              certificates QR + code se verify hone yogya
            </p>
          </div>
          <div className="rounded-xl border border-navy-900/10 bg-white p-6">
            <p className="font-display text-3xl font-bold text-navy-900">
              {accreditations.length}
            </p>
            <p className="mt-1 text-sm text-navy-700/80">
              registrations &amp; accreditations certificates par
            </p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
            Courses
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
            Jo courses affiliated centres chalate hain
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/courses?cat=${cat.slug}`}
                className="rounded-xl border border-navy-900/10 bg-paper p-5 transition hover:border-gold-500/60 hover:shadow-md">
                <p className="font-semibold text-navy-900">{cat.name}</p>
                <p className="mt-1 text-sm text-navy-700/70">
                  {cat.subCategories.reduce((acc, s) => acc + s.courses.length, 0)} courses
                </p>
              </Link>
            ))}
          </div>
          <Link
            href="/courses"
            className="mt-6 inline-block text-sm font-semibold text-navy-700 underline"
          >
            Poori course list dekhein
          </Link>
        </div>
      </section>

      {/* Franchise model */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
          Franchise model
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
          Institute ESV centre kaise banta hai
        </h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            [
              "1. Apply karein",
              "Online form bharein. Hamari team 3-5 working din me review karti hai.",
            ],
            [
              "2. Affiliation certificate",
              "Approval par aapko ESV centre ka affiliation certificate milta hai aur portal khulta hai.",
            ],
            [
              "3. Wallet se certificates",
              "Wallet recharge karein aur jitne certificates generate karein, utna hi balance deduct hota hai.",
            ],
          ].map(([t, d]) => (
            <li
              key={t}
              className="rounded-xl border border-navy-900/10 bg-white p-6"
            >
              <p className="font-display text-lg font-bold text-navy-900">
                {t}
              </p>
              <p className="mt-2 text-sm leading-6 text-navy-700/80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Team preview */}
      <section className="bg-navy-950 py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-bold">Team</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              [
                "Ajay Gupta",
                "Founder & CEO 15+ yrs",
                "Visionary leader transforming skill education.",
              ],
              [
                "Rahul Mishra",
                "Head of Education 12+ yrs",
                "Curriculum expert for innovative learning.",
              ],
              [
                "Neha Singh",
                "Placement Head",
                "Career mentor connecting students to MNCs.",
              ],
            ].map(([n, r, q]) => (
              <div
                key={n}
                className="rounded-xl bg-white/5 p-6 ring-1 ring-white/10"
              >
                <p className="font-display text-lg font-bold text-gold-300">
                  {n}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/60">
                  {r}
                </p>
                <p className="mt-3 text-sm text-white/80">{q}</p>
              </div>
            ))}
          </div>
          <Link
            href="/about"
            className="mt-6 inline-block text-sm font-semibold text-gold-300 underline"
          >
            About ESV aur registrations padhein
          </Link>
        </div>
      </section>
    </>
  );
}
