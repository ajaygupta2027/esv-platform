"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { enrollmentSchema } from "./schemas";
import { isStorageConfigured, putPublicObject, putPrivateObject } from "@/lib/infra/storage";

const CSV_MAX_ROWS = 200;

function normalizePhone(raw: string | null | undefined): string {
  return String(raw ?? "").replace(/\D/g, "").slice(-10);
}

function isNextRedirect(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const digest = (e as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

async function assertNoStaffCollision(
  phone: string | null,
  email: string | null,
): Promise<void> {
  if (phone) {
    const staffByPhone = await db.user.findUnique({
      where: { phone },
      select: { role: true },
    });
    if (staffByPhone && staffByPhone.role !== "STUDENT") {
      throw new Error(
        "Ye mobile number staff/franchise account se linked hai; student ke liye alag number use karein.",
      );
    }
  }

  if (email) {
    const normalizedEmail = email.toLowerCase();
    const staffByEmail = await db.user.findUnique({
      where: { email: normalizedEmail },
      select: { role: true },
    });
    if (staffByEmail && staffByEmail.role !== "STUDENT") {
      throw new Error(
        "Ye email staff/franchise account se linked hai; student ke liye alag email use karein.",
      );
    }
  }
}

async function myFranchiseId(): Promise<string> {
  const { userId } = await requireRoles("FRANCHISE");
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { franchiseId: true },
  });
  if (!user?.franchiseId) {
    throw new Error("Your account is not linked to an affiliated centre.");
  }
  return user.franchiseId;
}

export async function createEnrollmentAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("FRANCHISE");
    const me = await db.user.findUnique({ where: { id: userId }, select: { franchiseId: true } });
    if (!me?.franchiseId) throw new Error("Aapka centre link nahi hai.");

    const franchiseId = me.franchiseId; // non-null guarantee

    // Parse multi-section form data
    const studentName = String(formData.get("studentName") ?? "").trim();
    const fatherName = String(formData.get("fatherName") ?? "").trim();
    const motherName = String(formData.get("motherName") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const dob = String(formData.get("dob") || "");
    const gender = String(formData.get("gender") || "");
    const address = String(formData.get("address") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const state = String(formData.get("state") ?? "").trim();
    const pincode = String(formData.get("pincode") ?? "").trim();
    const qualification = String(formData.get("qualification") ?? "").trim();
    const educationNote = String(formData.get("educationNote") ?? "").trim();
    const courseSlug = String(formData.get("courseSlug") ?? "").trim();
    const session = String(formData.get("session") ?? "").trim();
    const grade = String(formData.get("grade") ?? "").trim();

    // File uploads
    let photoKey: string | null = null;
    const documents: { name: string; key: string }[] = [];

    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (!isStorageConfigured()) throw new Error("Storage configure nahi hai.");
      if (photo.size > 2 * 1024 * 1024) throw new Error("Photo 2MB se chhoti honi chahiye.");
      const ext = photo.name.split(".").pop() || "jpg";
      photoKey = `students/${me.franchiseId}/${Date.now()}-photo.${ext}`;
      await putPublicObject(photoKey, Buffer.from(await photo.arrayBuffer()), photo.type);
    }

    const docFiles = formData.getAll("documents") as File[];
    for (const doc of docFiles) {
      if (doc instanceof File && doc.size > 0) {
        if (doc.size > 5 * 1024 * 1024) throw new Error(`${doc.name} 5MB se bada hai.`);
        const ext = doc.name.split(".").pop() || "pdf";
        const key = `student-docs/${me.franchiseId}/${Date.now()}-${doc.name.replace(/[^\w.-]+/g, "_")}`;
        await putPrivateObject(key, Buffer.from(await doc.arrayBuffer()), doc.type);
        documents.push({ name: doc.name, key });
      }
    }

    // Validations
    if (studentName.length < 3) throw new Error("Student name kam se kam 3 characters ka hona chahiye.");
    if (!phone || !/^[6-9]\d{9}$/.test(phone)) throw new Error("Valid 10-digit mobile number chahiye.");
    if (!courseSlug) throw new Error("Course select karein.");
    if (!session) throw new Error("Session select karein.");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Email galat hai.");

    const course = await db.course.findUnique({ where: { slug: courseSlug } });
    if (!course || !course.active) throw new Error("Course active nahi hai.");

    // Phone uniqueness within franchise
    const phoneClash = await db.student.findFirst({
      where: { franchiseId: me.franchiseId, phone },
      select: { id: true, name: true },
    });
    if (phoneClash) throw new Error(`Ye phone "${phoneClash.name}" se already registered hai.`);

    await db.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          franchiseId,  // ✅ ab string hai, null nahi
          name: studentName,
          fatherName: fatherName || null,
          motherName: motherName || null,
          phone,
          email: email || null,
          dob: dob ? new Date(dob) : null,
          gender: gender || null,
          address: address || null,
          city: city || null,
          state: state || null,
          pincode: pincode || null,
          qualification: qualification || null,
          educationNote: educationNote || null,
          photoKey,
          documentsJson: documents,
          isEnabled: true,  // ✅ BUG FIX: immediately enabled
        },
      });
      await tx.enrollment.create({
        data: {
          studentId: student.id,
          courseId: course.id,
          franchiseId,  // ✅
          session: session || null,
          grade: grade || null,
          durationMonths: course.durationMonths,
          status: "ENROLLED",
        },
      });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Enrollment save nahi hui.";
    redirect(`/partner/students/new?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/students");
  redirect("/partner/students?ok=created");
}

export async function importEnrollmentsAction(formData: FormData) {
  try {
    const franchiseId = await myFranchiseId();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      throw new Error("Select a CSV file to import.");
    }
    if (file.size > 512 * 1024) {
      throw new Error("CSV file must be 512 KB or smaller.");
    }

    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error("CSV must include a header row and at least one record.");
    }

    const header = lines[0].toLowerCase();
    if (!header.startsWith("studentname,")) {
      throw new Error(
        "Expected header: studentName,fatherName,phone,email,courseSlug,grade",
      );
    }

    const courses = await db.course.findMany({ where: { active: true } });
    const bySlug = new Map(courses.map((c) => [c.slug.toLowerCase(), c]));

    const rows: {
      studentName: string;
      fatherName: string | null;
      phone: string | null;
      email: string | null;
      courseId: string;
      grade: string | null;
      durationMonths: number;
    }[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length && i <= CSV_MAX_ROWS; i++) {
      const [studentName, fatherName, rawPhone, rawEmail, courseSlug, grade] =
        lines[i].split(",").map((v) => v?.trim() ?? "");
      const course = bySlug.get((courseSlug ?? "").toLowerCase());
      const phone = rawPhone ? normalizePhone(rawPhone) : null;
      const email = rawEmail ? rawEmail.toLowerCase() : null;

      if (!studentName || studentName.length < 3) {
        errors.push(`row ${i}: invalid student name`);
        continue;
      }
      if (!course) {
        errors.push(`row ${i}: courseSlug "${courseSlug}" not found`);
        continue;
      }
      if (phone && !/^[6-9]\d{9}$/.test(phone)) {
        errors.push(`row ${i}: invalid mobile number`);
        continue;
      }

      try {
        await assertNoStaffCollision(phone, email);
      } catch (err) {
        errors.push(
          `row ${i}: ${err instanceof Error ? err.message : "staff account collision"}`,
        );
        continue;
      }

      rows.push({
        studentName,
        fatherName: fatherName || null,
        phone,
        email,
        courseId: course.id,
        grade: grade || null,
        durationMonths: course.durationMonths,
      });
    }

    if (lines.length - 1 > CSV_MAX_ROWS) {
      errors.push(`only first ${CSV_MAX_ROWS} rows processed`);
    }
    if (rows.length === 0) {
      throw new Error(
        `No valid rows found. ${errors.slice(0, 3).join("; ")}`,
      );
    }

    await db.$transaction(async (tx) => {
      for (const r of rows) {
        const student = await tx.student.create({
          data: {
            franchiseId,
            name: r.studentName,
            fatherName: r.fatherName,
            phone: r.phone,
            email: r.email,
          },
        });
        await tx.enrollment.create({
          data: {
            studentId: student.id,
            courseId: r.courseId,
            franchiseId,
            grade: r.grade,
            durationMonths: r.durationMonths,
          },
        });
      }
    });

    const { userId } = await requireRoles("FRANCHISE");
    await logAudit(userId, "enrollment.imported", "Enrollment", franchiseId, {
      created: rows.length,
      skipped: errors.length,
    });

    const summary = `Import: ${rows.length} created, ${errors.length} skipped`;
    const detail = errors.length ? ` (${errors.slice(0, 2).join("; ")})` : "";
    redirect(`/partner/students?ok=${encodeURIComponent(summary + detail)}`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    const msg = e instanceof Error ? e.message : "CSV import failed.";
    redirect(`/partner/students/import?error=${encodeURIComponent(msg)}`);
  }
}

export async function updateStudentAction(formData: FormData) {
  const studentId = String(formData.get("studentId") ?? "");
  try {
    const { userId } = await requireRoles("FRANCHISE");
    const me = await db.user.findUnique({
      where: { id: userId },
      select: { franchiseId: true },
    });
    if (!me?.franchiseId) throw new Error("Aapka centre link nahi hai.");

    const name = String(formData.get("name") ?? "").trim();
    const fatherName = String(formData.get("fatherName") ?? "").trim();
    const rawPhone = String(formData.get("phone") ?? "").trim();
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    const email = String(formData.get("email") ?? "").trim().toLowerCase() || null;

    if (name.length < 3) {
      throw new Error("Naam kam se kam 3 characters ka hona chahiye.");
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      throw new Error("Mobile number galat hai.");
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error("Email galat hai.");
    }

    await assertNoStaffCollision(phone, email);

    // Phone uniqueness within franchise (exclude self)
    if (phone) {
      const clash = await db.student.findFirst({
        where: {
          franchiseId: me.franchiseId,
          phone,
          NOT: { id: studentId },
        },
        select: { id: true, name: true },
      });
      if (clash) {
        throw new Error(`Ye phone "${clash.name}" se already registered hai.`);
      }
    }

    await db.student.update({
      where: { id: studentId, franchiseId: me.franchiseId },
      data: {
        name,
        fatherName: fatherName || null,
        phone,
        email,
      },
    });

    revalidatePath("/partner/students");
    redirect(`/partner/students/${studentId}/edit?ok=saved`);
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    const msg = e instanceof Error ? e.message : "Update fail hua.";
    redirect(`/partner/students/${studentId}/edit?error=${encodeURIComponent(msg)}`);
  }
}
