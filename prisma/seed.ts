import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const ACCREDITATIONS = [
  { key: "ISO_9001_2015", name: "ISO 9001:2015 Certified", logoKey: "accreditations/iso-9001.svg", order: 1 },
  { key: "ISO_21001", name: "ISO 21001 Certified", logoKey: "accreditations/iso-21001.svg", order: 2 },
  { key: "MSME_UDYAM", name: "MSME Registered (Udyam)", logoKey: "accreditations/msme.svg", order: 3 },
  { key: "NGO_SWFSC", name: "Suseema Welfare Foundation Surguja Chhattisgarh", logoKey: "accreditations/ngo.svg", order: 4 },
  { key: "IAF", name: "IAF Accredited", logoKey: "accreditations/iaf.svg", order: 5 },
];

const CATEGORIES = [
  {
    name: "Computer",
    slug: "computer",
    icon: "Monitor",
    description: "Basic computer courses for office work and daily use",
    subs: [
      {
        name: "Basic Computer",
        slug: "basic-computer",
        courses: [
          { title: "Diploma in Computer Applications (DCA)", slug: "dca", duration: 6, admission: 50000, certificate: 20000, bags: 15000, pen: 5000, diary: 5000 },
          { title: "Certificate in Computer Applications (CCA)", slug: "cca", duration: 3, admission: 30000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Typing (Hindi/English)", slug: "typing", duration: 3, admission: 20000, certificate: 10000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
      {
        name: "Diploma & Office Automation",
        slug: "office-automation",
        courses: [
          { title: "Post Graduate Diploma in Computer Applications (PGDCA)", slug: "pgdca", duration: 12, admission: 75000, certificate: 25000, bags: 15000, pen: 5000, diary: 5000 },
          { title: "Advanced Diploma in Computer Applications (ADCA)", slug: "adca", duration: 12, admission: 70000, certificate: 25000, bags: 15000, pen: 5000, diary: 5000 },
          { title: "Office Automation & MIS Reporting", slug: "office-automation", duration: 3, admission: 30000, certificate: 12000, bags: 10000, pen: 3000, diary: 3000 },
        ],
      },
      {
        name: "Accounts & Tally",
        slug: "accounts-tally",
        courses: [
          { title: "Tally Prime with GST", slug: "tally-gst", duration: 3, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Advanced Excel", slug: "advanced-excel", duration: 2, admission: 25000, certificate: 10000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
    ],
  },
  {
    name: "IT & Programming",
    slug: "it-programming",
    icon: "Code",
    description: "Programming, web development aur IT skills",
    subs: [
      {
        name: "Web Development",
        slug: "web-dev",
        courses: [
          { title: "Python & Full Stack Development", slug: "python-full-stack", duration: 6, admission: 80000, certificate: 25000, bags: 15000, pen: 5000, diary: 5000 },
          { title: "Web Designing (HTML/CSS/JS)", slug: "web-designing", duration: 4, admission: 50000, certificate: 20000, bags: 12000, pen: 4000, diary: 4000 },
        ],
      },
      {
        name: "Programming",
        slug: "programming",
        courses: [
          { title: "C / C++ Programming", slug: "cpp", duration: 4, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Java Programming", slug: "java", duration: 4, admission: 50000, certificate: 20000, bags: 12000, pen: 4000, diary: 4000 },
        ],
      },
      {
        name: "Database & SQL",
        slug: "database-sql",
        courses: [
          { title: "SQL & Relational Database Design", slug: "sql-database", duration: 2, admission: 30000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
          { title: "Data Analytics Fundamentals", slug: "data-analytics", duration: 3, admission: 45000, certificate: 18000, bags: 10000, pen: 3000, diary: 3000 },
        ],
      },
      {
        name: "Mobile App Development",
        slug: "mobile-app-dev",
        courses: [
          { title: "Android App Development Basics", slug: "android-basics", duration: 4, admission: 55000, certificate: 20000, bags: 12000, pen: 3000, diary: 3000 },
        ],
      },
    ],
  },
  {
    name: "Mehandi Designing",
    slug: "mehandi",
    icon: "Sparkles",
    description: "Professional mehandi art courses",
    subs: [
      {
        name: "Mehandi Art",
        slug: "mehandi-art",
        courses: [
          { title: "Basic Mehandi Course", slug: "basic-mehandi", duration: 2, admission: 30000, certificate: 15000, bags: 10000, pen: 2000, diary: 3000 },
          { title: "Arabic Mehandi Design", slug: "arabic-mehandi", duration: 1, admission: 20000, certificate: 10000, bags: 8000, pen: 2000, diary: 2000 },
          { title: "Bridal Mehandi Specialist", slug: "bridal-mehandi", duration: 3, admission: 50000, certificate: 20000, bags: 12000, pen: 3000, diary: 3000 },
        ],
      },
      {
        name: "Contemporary & Fusion Henna",
        slug: "fusion-henna",
        courses: [
          { title: "Indo-Arabic & Portrait Mehandi", slug: "portrait-mehandi", duration: 2, admission: 35000, certificate: 15000, bags: 10000, pen: 2000, diary: 3000 },
        ],
      },
    ],
  },
  {
    name: "Beauty & Salon",
    slug: "beauty",
    icon: "Heart",
    description: "Complete beauty and salon training",
    subs: [
      {
        name: "Beauty Courses",
        slug: "beauty-courses",
        courses: [
          { title: "Complete Beauty & Salon Certificate Course", slug: "beauty-salon", duration: 6, admission: 60000, certificate: 25000, bags: 15000, pen: 5000, diary: 5000 },
          { title: "Bridal Makeup Specialist", slug: "bridal-makeup", duration: 3, admission: 50000, certificate: 20000, bags: 12000, pen: 4000, diary: 4000 },
          { title: "Hair Styling & Cutting", slug: "hair-styling", duration: 3, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Nail Art & Extension", slug: "nail-art", duration: 2, admission: 30000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
      {
        name: "Skin Care & Aesthetics",
        slug: "skin-care",
        courses: [
          { title: "Skin Care, Facials & Spa Therapy", slug: "skin-care-facials", duration: 3, admission: 45000, certificate: 18000, bags: 12000, pen: 3000, diary: 3000 },
        ],
      },
    ],
  },
  {
    name: "Cake Baking",
    slug: "cake-baking",
    icon: "Cake",
    description: "Professional baking and cake decoration",
    subs: [
      {
        name: "Baking Courses",
        slug: "baking-courses",
        courses: [
          { title: "Cake Making & Baking Course", slug: "cake-baking", duration: 3, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Advanced Cake Decoration", slug: "cake-decoration", duration: 2, admission: 35000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
          { title: "Pastry & Bakery Management", slug: "pastry-bakery", duration: 4, admission: 50000, certificate: 20000, bags: 12000, pen: 3000, diary: 3000 },
        ],
      },
      {
        name: "Cookies & Chocolatiering",
        slug: "cookies-chocolate",
        courses: [
          { title: "Artisanal Cookies, Brownies & Chocolates", slug: "cookies-chocolates", duration: 2, admission: 30000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
    ],
  },
  {
    name: "Electrician",
    slug: "electrician",
    icon: "Zap",
    description: "Electrical work and safety certification",
    subs: [
      {
        name: "Electrical Trades",
        slug: "electrical-trades",
        courses: [
          { title: "Electrician Certificate Course", slug: "electrician", duration: 6, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "House Wiring Specialist", slug: "house-wiring", duration: 3, admission: 30000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
          { title: "Industrial Electrician", slug: "industrial-electrician", duration: 6, admission: 50000, certificate: 20000, bags: 12000, pen: 3000, diary: 3000 },
        ],
      },
      {
        name: "Solar & Inverter Systems",
        slug: "solar-inverter",
        courses: [
          { title: "Rooftop Solar & Inverter Installation", slug: "solar-inverter-tech", duration: 3, admission: 45000, certificate: 18000, bags: 10000, pen: 3000, diary: 3000 },
        ],
      },
    ],
  },
  {
    name: "Plumbing",
    slug: "plumbing",
    icon: "Droplets",
    description: "Plumbing and pipe fitting certification",
    subs: [
      {
        name: "Plumbing Trades",
        slug: "plumbing-trades",
        courses: [
          { title: "Plumbing Certificate Course", slug: "plumbing", duration: 6, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Pipe Fitting Specialist", slug: "pipe-fitting", duration: 3, admission: 30000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
      {
        name: "Sanitary & Water Systems",
        slug: "sanitary-systems",
        courses: [
          { title: "Sanitaryware, Drainage & Pump Maintenance", slug: "sanitary-maintenance", duration: 3, admission: 35000, certificate: 15000, bags: 10000, pen: 2000, diary: 3000 },
        ],
      },
    ],
  },
  {
    name: "Tailoring",
    slug: "tailoring",
    icon: "Scissors",
    description: "Tailoring and dress designing",
    subs: [
      {
        name: "Tailoring Courses",
        slug: "tailoring-courses",
        courses: [
          { title: "Tailoring & Dress Designing Course", slug: "tailoring", duration: 6, admission: 40000, certificate: 15000, bags: 10000, pen: 3000, diary: 3000 },
          { title: "Boutique Management", slug: "boutique", duration: 3, admission: 35000, certificate: 12000, bags: 8000, pen: 2000, diary: 2000 },
        ],
      },
      {
        name: "Pattern Making & Embroidery",
        slug: "pattern-embroidery",
        courses: [
          { title: "Garment Pattern Drafting & Hand Embroidery", slug: "pattern-embroidery", duration: 3, admission: 35000, certificate: 15000, bags: 10000, pen: 2000, diary: 3000 },
        ],
      },
    ],
  },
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
        name: "Ajay Kumar Gupta",
        email,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    console.warn(
      `[seed] SUPER_ADMIN created: ${email} — first login ke baad password change karein.`
    );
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
  const TEMPLATES: {
    channel: "EMAIL" | "WHATSAPP" | "INAPP";
    eventKey: string;
    providerTemplateId?: string | null;
    subject?: string | null;
    body: string;
  }[] = [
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
      { channel: "EMAIL", eventKey: "certificate.issued", subject: "Certificate issued — {{serial}}", body: "Namaste {{studentName}},\n\nCourse: {{courseTitle}}\nFee Paid: ₹{{courseFee}}\nCertificate No: {{serial}}\nVerify link: {{verifyUrl}}\n\nPDF student portal me bhi available hai.\n\n— EduSkillVision" },
      { channel: "WHATSAPP", eventKey: "certificate.issued", providerTemplateId: null, body: "Certificate issued: {{studentName}} – {{courseTitle}} ({{serial}}). Verify: {{verifyUrl}}" },
      { channel: "INAPP", eventKey: "certificate.issued", subject: "Naya certificate", body: "{{studentName}} ka certificate {{serial}} issue hua." },
      { channel: "EMAIL", eventKey: "price.updated", subject: "Certificate price update", body: "Certificate price ₹{{oldPrice}} se ₹{{newPrice}} ho raha hai.\nEffective: {{effectiveDate}}\n{{note}}\n\n— EduSkillVision" },
      { channel: "WHATSAPP", eventKey: "price.updated", providerTemplateId: null, body: "Price update: ₹{{oldPrice}} → ₹{{newPrice}}, effective {{effectiveDate}}." },
      { channel: "INAPP", eventKey: "price.updated", subject: "Price update", body: "Certificate price ₹{{newPrice}} hoga {{effectiveDate}} se." },
      { channel: "EMAIL", eventKey: "franchise.suspended", subject: "Centre suspended", body: "{{instituteName}}: centre suspend kiya gaya hai. Certificate generation band hai.\nContact: +91 84630 65317" },
      { channel: "EMAIL", eventKey: "franchise.reactivated", subject: "Centre reactivated", body: "{{instituteName}}: centre dobara active hai. Login: {{loginUrl}}" },
      { channel: "EMAIL", eventKey: "contact.message", subject: "Website enquiry: {{name}}", body: "{{name}} ({{email}})\n\n{{message}}" },
      { channel: "EMAIL", eventKey: "renewal.reminder", subject: "Affiliation renewal reminder — {{daysRemaining}} days left", body: "{{instituteName}} ({{code}}),\n\nAapki affiliation {{dueDate}} ko expire ho rahi hai.\n{{daysRemaining}} days remaining.\n\nRenewal fee: ₹999\nLogin: https://eduskillvision.com/login\n\n— EduSkillVision" },
      { channel: "WHATSAPP", eventKey: "renewal.reminder", providerTemplateId: null, body: "{{instituteName}}: affiliation {{daysRemaining}} days me expire. Renew: https://eduskillvision.com/login" },
      { channel: "INAPP", eventKey: "renewal.reminder", subject: "Renewal Reminder", body: "{{daysRemaining}} days remaining for affiliation renewal." },
      { channel: "EMAIL", eventKey: "renewal.approved", subject: "Renewal approved — {{code}}", body: "{{instituteName}},\n\nAapka renewal approve ho gaya.\nNew valid until: {{validUntil}}\n\n— EduSkillVision" },
      { channel: "EMAIL", eventKey: "course.price.updated", subject: "Course fees updated — {{categoryName}}", body: "Namaste,\n\nEduSkillVision ne {{categoryName}} category ke course fees update kiye hain:\n\n{{courseList}}\n\n{{note}}\n\n— EduSkillVision HQ" },
      { channel: "WHATSAPP", eventKey: "course.price.updated", providerTemplateId: null, body: "{{categoryName}} course fees updated. Details: {{courseList}}" },
      { channel: "INAPP", eventKey: "course.price.updated", subject: "Fee Update: {{categoryName}}", body: "{{categoryName}} category ke course fees revise hue hain." },
    ];

  for (const t of TEMPLATES) {
    await db.notificationTemplate.upsert({
      where: { channel_eventKey: { channel: t.channel, eventKey: t.eventKey } },
      update: {},
      create: {
        channel: t.channel,
        eventKey: t.eventKey,
        providerTemplateId: t.providerTemplateId ?? null,
        subject: t.subject ?? null,
        body: t.body,
      },
    });
  }
  console.log("[seed] notification templates ready.");

  // === App settings ===
  for (const [key, value] of [
    ["STUDENT_OTP_CHANNEL", "email"],
    ["ADMIN_UPI_ID", ""],
    ["ADMIN_BANK_DETAILS", "EduSkillVision · Contact support for bank details"],
    [
      "OFFLINE_PAYMENT_NOTE",
      "UPI/Bank transfer ke baad UTR/ref number admin ko call ya WhatsApp par batayein; credit 1 working din me hota hai.",
    ],
    ["TEST_MODE_ENABLED", "true"],           // Global test mode toggle
    ["TEST_ACCOUNT_PREFIX", "TEST"],         // Test franchise code prefix
    ["TEST_ADMIN_EMAIL", "vikrambarman1207@gmail.com.com"],
    ["TEST_ADMIN_PASSWORD", "Test@Vi2026"],
    ["TEST_FRANCHISE_EMAIL", "vikram98263@gmail.com"],
    ["TEST_FRANCHISE_PASSWORD", "Test@Franchise2026"],
    ["TEST_STUDENT_PHONE", "9009087883"],
  ] as const) {
    await db.appSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  // === Student OTP WhatsApp template ===
  await db.notificationTemplate.upsert({
    where: { channel_eventKey: { channel: "WHATSAPP", eventKey: "student.otp" } },
    update: {},
    create: {
      channel: "WHATSAPP",
      eventKey: "student.otp",
      providerTemplateId: null,
      body: "Aapka EduSkillVision login OTP: {{otp}} — 5 minute valid.",
    },
  });

  // === Categories + SubCategories + Courses ===
  for (let i = 0; i < CATEGORIES.length; i++) {
    const cat = CATEGORIES[i];
    const category = await db.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon, order: i + 1 },
      create: { name: cat.name, slug: cat.slug, description: cat.description, icon: cat.icon, order: i + 1 },
    });

    for (let j = 0; j < cat.subs.length; j++) {
      const sub = cat.subs[j];
      let subCat = await db.subCategory.findFirst({
        where: {
          OR: [{ categoryId: category.id, slug: sub.slug }, { slug: sub.slug }],
        },
      });

      if (subCat) {
        subCat = await db.subCategory.update({
          where: { id: subCat.id },
          data: {
            categoryId: category.id,
            name: sub.name,
            slug: sub.slug,
            order: j + 1,
            active: true,
          },
        });
      } else {
        subCat = await db.subCategory.create({
          data: {
            categoryId: category.id,
            name: sub.name,
            slug: sub.slug,
            order: j + 1,
            active: true,
          },
        });
      }

      for (const c of sub.courses) {
        const total = c.admission + c.certificate + c.bags + c.pen + c.diary;
        await db.course.upsert({
          where: { slug: c.slug },
          update: {
            title: c.title,
            subCategoryId: subCat.id,
            categoryId: category.id,
            durationMonths: c.duration,
            admissionFeePaise: c.admission,
            certificateFeePaise: c.certificate,
            bagsFeePaise: c.bags,
            penFeePaise: c.pen,
            diaryFeePaise: c.diary,
            totalFeePaise: total,
          },
          create: {
            slug: c.slug,
            title: c.title,
            subCategoryId: subCat.id,
            categoryId: category.id,
            durationMonths: c.duration,
            admissionFeePaise: c.admission,
            certificateFeePaise: c.certificate,
            bagsFeePaise: c.bags,
            penFeePaise: c.pen,
            diaryFeePaise: c.diary,
            totalFeePaise: total,
          },
        });
      }
    }
  }

  // === Renewal settings ===
  for (const [key, value] of [
    ["AFFILIATION_INITIAL_FEE", "199900"],
    ["AFFILIATION_RENEWAL_FEE", "99900"],
    ["AFFILIATION_VALIDITY_DAYS", "365"],
    ["GRACE_PERIOD_DAYS", "15"],
    ["DEFAULT_SESSION", "2026-JAN"],
  ] as const) {
    await db.appSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  console.log("[seed] categories, subcategories, courses, renewal settings seeded.");
  console.log("[seed] done: accreditations, price config, notifications, settings, catalog all seeded.");


  // === TEST ACCOUNTS ===
  const testModeEnabled = (await db.appSetting.findUnique({ where: { key: "TEST_MODE_ENABLED" } }))?.value === "true";

  if (testModeEnabled) {
    // ✅ Fallback ke saath resolve karo — `string | undefined` ko `string` me convert
    const testAdminEmail = process.env.TEST_ADMIN_EMAIL ?? "vikrambarman1207@gmail.com";
    const testAdminPassword = process.env.TEST_ADMIN_PASSWORD ?? "Test@Vi2026";
    const testFranchiseEmail = process.env.TEST_FRANCHISE_EMAIL ?? "vikram98263@gmail.com";
    const testFranchisePassword = process.env.TEST_FRANCHISE_PASSWORD ?? "Test@Fran2026";
    const testStudentPhone = process.env.TEST_STUDENT_PHONE ?? "9009087883";

    // Test Admin
    await db.user.upsert({
      where: { email: testAdminEmail },
      update: { isTestAccount: true },
      create: {
        role: "SUPER_ADMIN",
        name: "Test Admin",
        email: testAdminEmail,
        passwordHash: await bcrypt.hash(testAdminPassword, 12),
        isTestAccount: true,
        isActive: true,
      },
    });

    // Test Franchise
    const testFranchiseCode = "TEST/2026/0001";
    const testFranchise = await db.franchise.upsert({
      where: { code: testFranchiseCode },
      update: { isTestAccount: true },
      create: {
        code: testFranchiseCode,
        instituteName: "Demo Computer Academy (Test)",
        ownerName: "Test Owner",
        ownerEmail: testFranchiseEmail,  // ✅ ab guaranteed string hai
        ownerPhone: "9999999998",
        address: "Test Address, Demo City",
        city: "Demo City",
        state: "Test State",
        status: "APPROVED",
        isTestAccount: true,
        renewalStatus: "CURRENT",
        renewalDueAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        affiliationValidFrom: new Date(),
        affiliationValidTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        registeredCategories: [],
      },
    });

    // Test Franchise Wallet
    await db.wallet.upsert({
      where: { franchiseId: testFranchise.id },
      update: {},
      create: {
        franchiseId: testFranchise.id,
        balancePaise: 1000000,
        isFrozen: false,
      },
    });

    // Test Franchise User
    await db.user.upsert({
      where: { email: testFranchiseEmail },
      update: { isTestAccount: true },
      create: {
        role: "FRANCHISE",
        name: "Test Franchise Owner",
        email: testFranchiseEmail,
        passwordHash: await bcrypt.hash(testFranchisePassword, 12),
        franchiseId: testFranchise.id,
        isTestAccount: true,
        isActive: true,
      },
    });

    // Test Student
    const testStudent = await db.student.findFirst({ where: { phone: testStudentPhone } });
    if (!testStudent) {
      await db.student.create({
        data: {
          franchiseId: testFranchise.id,
          name: "Test Student",
          fatherName: "Test Father",
          phone: testStudentPhone,
          email: "teststudent@demo.com",
          isTestAccount: true,
        },
      });
    } else {
      await db.student.update({
        where: { id: testStudent.id },
        data: { isTestAccount: true },
      });
    }

    console.log("[seed] Test accounts created:");
    console.log("  Admin:  ", testAdminEmail, "/", testAdminPassword);
    console.log("  Franchise:", testFranchiseEmail, "/", testFranchisePassword);
    console.log("  Student Phone:", testStudentPhone);
  }
}


main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
