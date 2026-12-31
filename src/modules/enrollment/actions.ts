"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { enrollmentSchema } from "./schemas";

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
    const franchiseId = await myFranchiseId();
    const parsed = enrollmentSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      throw new Error(
        parsed.error.issues[0]?.message ?? "Please check the enrollment form.",
      );
    }

    const course = await db.course.findUnique({
      where: { slug: parsed.data.courseSlug },
    });
    if (!course || !course.active) {
      throw new Error("Select an active course from the catalog.");
    }

    const phone = parsed.data.phone ? normalizePhone(parsed.data.phone) : null;
    const email = parsed.data.email ? parsed.data.email.trim().toLowerCase() : null;
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }

    await assertNoStaffCollision(phone, email);

    await db.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          franchiseId,
          name: parsed.data.studentName,
          fatherName: parsed.data.fatherName || null,
          phone,
          email,
        },
      });
      await tx.enrollment.create({
        data: {
          studentId: student.id,
          courseId: course.id,
          franchiseId,
          grade: parsed.data.grade || null,
          durationMonths: parsed.data.durationMonths ?? course.durationMonths,
        },
      });
    });

    revalidatePath("/partner/students");
    revalidatePath("/partner/certificates");
    redirect("/partner/students?ok=created");
  } catch (e) {
    if (isNextRedirect(e)) throw e;
    const msg =
      e instanceof Error ? e.message : "Unable to save enrollment.";
    redirect(`/partner/students/new?error=${encodeURIComponent(msg)}`);
  }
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
