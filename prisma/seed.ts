import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const COURSES = [
  { slug: "dca", title: "Diploma in Computer Applications (DCA)", category: "COMPUTER", durationMonths: 6 },
  { slug: "tally-gst", title: "Tally Prime with GST", category: "ACCOUNTS", durationMonths: 3 },
  { slug: "python-full-stack", title: "Python & Full Stack Development", category: "IT", durationMonths: 3 },
  { slug: "beauty-salon", title: "Complete Beauty & Salon Certificate Course", category: "BEAUTY", durationMonths: 6 },
  { slug: "cake-baking", title: "Cake Making & Baking Course", category: "BAKING", durationMonths: 3 },
  { slug: "plumbing", title: "Plumbing Certificate Course", category: "TRADE", durationMonths: 6 },
  { slug: "tailoring", title: "Tailoring & Dress Designing Course", category: "TRADE", durationMonths: 6 },
  { slug: "electrician", title: "Electrician Certificate Course", category: "TRADE", durationMonths: 6 },
];

const ACCREDITATIONS = [
  { key: "ISO_9001_2015", name: "ISO 9001:2015 Certified", logoKey: "accreditations/iso-9001.svg", order: 1 },
  { key: "ISO_21001", name: "ISO 21001 Certified", logoKey: "accreditations/iso-21001.svg", order: 2 },
  { key: "MSME_UDYAM", name: "MSME Registered (Udyam)", logoKey: "accreditations/msme.svg", order: 3 },
  { key: "NGO_MMHSSS", name: "Maa Mahamaya Shivam Samaj Seva Samiti", logoKey: "accreditations/ngo.svg", order: 4 },
  { key: "IAF", name: "IAF Accredited", logoKey: "accreditations/iaf.svg", order: 5 },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "eduskillvision@gmail.com";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "Esv@Admin2026";

  const existing = await db.user.findUnique({ where: { email } });
  if (!existing) {
    await db.user.create({
      data: {
        role: "SUPER_ADMIN",
        name: "Ajay Gupta",
        email,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    console.warn(`[seed] SUPER_ADMIN created: ${email} — first login ke baad password change karein.`);
  }

  for (const c of COURSES) {
    await db.course.upsert({ where: { slug: c.slug }, update: c, create: c });
  }

  for (const a of ACCREDITATIONS) {
    await db.accreditation.upsert({ where: { key: a.key }, update: a, create: a });
  }

  const existingPrice = await db.priceConfig.findFirst({
    where: { key: "CERTIFICATE_PRICE" },
    orderBy: { effectiveFrom: "desc" },
  });
  if (!existingPrice) {
    await db.priceConfig.create({
      data: {
        key: "CERTIFICATE_PRICE",
        valuePaise: 20000,
        effectiveFrom: new Date(),
        note: "Initial seed rate",
      },
    });
  }


  console.log("[seed] done: courses, accreditations, price config ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
