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
  // === Admin user ===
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

  // === Courses ===
  for (const c of COURSES) {
    await db.course.upsert({ where: { slug: c.slug }, update: c, create: c });
  }

  // === Accreditations ===
  for (const a of ACCREDITATIONS) {
    await db.accreditation.upsert({ where: { key: a.key }, update: a, create: a });
  }

  // === Price config ===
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

  // === Notification templates ===
  const TEMPLATES: { channel: "EMAIL" | "WHATSAPP" | "INAPP"; eventKey: string; providerTemplateId?: string | null; subject?: string | null; body: string }[] = [
    { channel: "EMAIL", eventKey: "franchise.application_submitted", subject: "Nayi franchise application {{applicationNo}}", body: "Institute: {{instituteName}}\nOwner: {{ownerName}} ({{ownerPhone}})\nApplication: {{applicationNo}}\n\nAdmin console me review karein." },
    { channel: "EMAIL", eventKey: "franchise.approved", subject: "ESV centre approval — {{code}}", body: "Badhai ho {{instituteName}}!\nAapka centre code: {{code}}\nPartner login: {{loginUrl}}\n\nWallet recharge karne ke baad certificates issue kar sakte hain." },
    { channel: "WHATSAPP", eventKey: "franchise.approved", providerTemplateId: null, body: "Badhai ho {{instituteName}}! ESV centre {{code}} approve hua. Login: {{loginUrl}}" },
    { channel: "INAPP", eventKey: "franchise.approved", subject: "Centre approved", body: "Aapka centre {{code}} approve ho gaya hai." },
    { channel: "EMAIL", eventKey: "franchise.rejected", subject: "Franchise application update", body: "{{instituteName}} ki application review hui.\nDecision: Reject\nReason: {{reason}}\n\nSawal ho to call karein: +91 84630 65317" },
    { channel: "WHATSAPP", eventKey: "franchise.rejected", providerTemplateId: null, body: "{{instituteName}}: application update. Reason: {{reason}}" },
    { channel: "EMAIL", eventKey: "franchise.changes_requested", subject: "Application me changes chahiye", body: "{{instituteName}} ki application ke liye ye changes chahiye:\n{{reason}}\n\nStatus page: {{loginUrl}}" },
    { channel: "EMAIL", eventKey: "wallet.recharged", subject: "Wallet receipt — ₹{{amount}}", body: "{{instituteName}}\n₹{{amount}} wallet me credit hua.\nMethod: {{method}}\nBalance: ₹{{balance}}\nRef: {{rzpPaymentId}}" },
    { channel: "WHATSAPP", eventKey: "wallet.recharged", providerTemplateId: null, body: "{{instituteName}}: ₹{{amount}} wallet credit ({{method}}). Balance ₹{{balance}}." },
    { channel: "INAPP", eventKey: "wallet.recharged", subject: "Wallet recharge", body: "₹{{amount}} credit hua. Balance: ₹{{balance}}" },
    { channel: "EMAIL", eventKey: "certificate.issued", subject: "Aapka certificate — {{serial}}", body: "Priya {{studentName}},\nCourse: {{courseTitle}}\nCertificate No: {{serial}}\nVerify link: {{verifyUrl}}\n\nPDF student portal me bhi available hai." },
    { channel: "WHATSAPP", eventKey: "certificate.issued", providerTemplateId: null, body: "Certificate issued: {{studentName}} – {{courseTitle}} ({{serial}}). Verify: {{verifyUrl}}" },
    { channel: "INAPP", eventKey: "certificate.issued", subject: "Naya certificate", body: "{{studentName}} ka certificate {{serial}} issue hua." },
    { channel: "EMAIL", eventKey: "price.updated", subject: "Certificate price update", body: "Certificate price ₹{{oldPrice}} se ₹{{newPrice}} ho raha hai.\nEffective: {{effectiveDate}}\n{{note}}\n\n— EduSkillVision" },
    { channel: "WHATSAPP", eventKey: "price.updated", providerTemplateId: null, body: "Price update: ₹{{oldPrice}} → ₹{{newPrice}}, effective {{effectiveDate}}." },
    { channel: "INAPP", eventKey: "price.updated", subject: "Price update", body: "Certificate price ₹{{newPrice}} hoga {{effectiveDate}} se." },
    { channel: "EMAIL", eventKey: "franchise.suspended", subject: "Centre suspended", body: "{{instituteName}}: centre suspend kiya gaya hai. Certificate generation band hai.\nContact: +91 84630 65317" },
    { channel: "EMAIL", eventKey: "franchise.reactivated", subject: "Centre reactivated", body: "{{instituteName}}: centre dobara active hai. Login: {{loginUrl}}" },
    { channel: "EMAIL", eventKey: "contact.message", subject: "Website enquiry: {{name}}", body: "{{name}} ({{email}})\n\n{{message}}" },
  ];

  for (const t of TEMPLATES) {
    await db.notificationTemplate.upsert({
      where: { channel_eventKey: { channel: t.channel, eventKey: t.eventKey } },
      update: {},
      create: { channel: t.channel, eventKey: t.eventKey, providerTemplateId: t.providerTemplateId ?? null, subject: t.subject ?? null, body: t.body },
    });
  }
  console.log("[seed] notification templates ready.");

  // === App settings ===
  for (const [key, value] of [
    ["STUDENT_OTP_CHANNEL", "email"],
    ["ADMIN_UPI_ID", ""],
    ["ADMIN_BANK_DETAILS", "EduSkillVision · Contact support for bank details"],
    ["OFFLINE_PAYMENT_NOTE", "UPI/Bank transfer ke baad UTR/ref number admin ko call ya WhatsApp par batayein; credit 1 working din me hota hai."],
  ] as const) {
    await db.appSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  // === Student OTP WhatsApp template (for future use when Meta portfolio verifies) ===
  await db.notificationTemplate.upsert({
    where: { channel_eventKey: { channel: "WHATSAPP", eventKey: "student.otp" } },
    update: {},
    create: { channel: "WHATSAPP", eventKey: "student.otp", providerTemplateId: null, body: "Aapka EduSkillVision login OTP: {{otp}} — 5 minute valid." },
  });

  console.log("[seed] app settings + student OTP template ready.");
  console.log("[seed] done: courses, accreditations, price config, notifications, settings all seeded.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());