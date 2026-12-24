import type { Metadata } from "next";
import { db } from "@/lib/infra/db";

export const metadata: Metadata = {
  title: "About",
  description:
    "EduSkillVision — Ambikapur, Chhattisgarh se skill education franchise aur verifiable certificates.",
};

export default async function AboutPage() {
  const accreditations = await db.accreditation.findMany({
    orderBy: { order: "asc" },
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">
        About EduSkillVision
      </h1>
      <div className="mt-6 max-w-3xl space-y-4 text-sm leading-7 text-navy-700/90">
        <p>
          EduSkillVision ki shuruaat ek seedhi samasya se hui: chhote sheharon
          ke skill institutes — computer academies, coaching centres, salon
          training, ITI-type trades me padhne wale students ke certificates ka
          bharosa door ke employer ya kisi dusri sanstha ke paas nahi hota.
          Certificate milta hai, par uski authenticity check karne ka koi
          tarika nahi hota.
        </p>
        <p>
          Hum isliye franchise model par kaam karte hain. Institute ESV centre
          banta hai, apne students ko wahi padhata hai, aur course complete hone
          par certificate EduSkillVision ke platform se issue hota hai — serial
          number aur QR code ke saath, jo koi bhi vyakti hamari website par
          verify kar sakta hai. Certificate par hamari registrations (ISO, MSME,
          NGO affiliation) ke logos chhapte hain, isliye certificate ka weight
          student ko milta hai.
        </p>
        <p>
          EduSkillVision Education Pvt. Ltd. ka head office Ambikapur, Surguja
          (Chhattisgarh) me hai aur platform Maa Mahamaya Shivam Samaj Seva
          Samiti ke saath milkar chalta hai.
        </p>
      </div>

      <h2 className="mt-14 font-display text-2xl font-bold text-navy-900">
        Team
      </h2>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {[
          [
            "Ajay Gupta",
            "Founder & CEO",
            "15+ Yrs",
            "Visionary leader transforming skill education.",
          ],
          [
            "Rahul Mishra",
            "Head of Education",
            "12+ Yrs",
            "Curriculum expert for innovative learning.",
          ],
          [
            "Neha Singh",
            "Placement Head",
            "-",
            "Career mentor connecting students to MNCs.",
          ],
        ].map(([n, r, y, q]) => (
          <div
            key={n}
            className="rounded-xl border border-navy-900/10 bg-white p-6"
          >
            <p className="font-display text-lg font-bold text-navy-900">{n}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-gold-600">
              {r} {y}
            </p>
            <p className="mt-3 text-sm text-navy-700/80">{q}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-14 font-display text-2xl font-bold text-navy-900">
        Registrations &amp; accreditations
      </h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {accreditations.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-navy-900/10 bg-white p-5"
          >
            <p className="font-semibold text-navy-900">{a.name}</p>
            <p className="mt-1 text-xs text-navy-700/60">
              {a.certNo ? `Certificate no. ${a.certNo}` : "Registration active"}
              {a.validFrom
                ? ` since ${new Date(a.validFrom).getFullYear()}`
                : ""}
            </p>
          </div>
        ))}
      </div>

      <h2 className="mt-14 font-display text-2xl font-bold text-navy-900">
        Head office
      </h2>
      <p className="mt-3 text-sm leading-6 text-navy-700/90">
        Flat 04, Near Sai Mandir, Gandhinagar, Ambikapur, Surguja, Chhattisgarh
        497001
        <br />
        +91 84630 65317 · info@eduskillvision.com
        <br />
        Regional office: Bilaspur, Chhattisgarh
      </p>
    </main>
  );
}
