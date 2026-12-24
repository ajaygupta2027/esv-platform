"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { enrollmentSchema } from "./schemas";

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
        parsed.error.issues[0]?.message ?? "Please check the enrollment form."
      );
    }

    const course = await db.course.findUnique({
      where: { slug: parsed.data.courseSlug },
    });
    if (!course || !course.active) {
      throw new Error("Select an active course from the catalog.");
    }

    await db.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          franchiseId,
          name: parsed.data.studentName,
          fatherName: parsed.data.fatherName || null,
          phone: parsed.data.phone || null,
          email: parsed.data.email || null,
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
  } catch (e) {
    const msg =
      e instanceof Error ? e.message : "Unable to save enrollment.";
    redirect(`/partner/students/new?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/partner/students");
  revalidatePath("/partner/certificates");
  redirect("/partner/students?ok=created");
}

const CSV_MAX_ROWS = 200;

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
        "Expected header: studentName,fatherName,phone,email,courseSlug,grade"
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
      const [studentName, fatherName, phone, email, courseSlug, grade] =
        lines[i].split(",").map((v) => v?.trim() ?? "");
      const course = bySlug.get((courseSlug ?? "").toLowerCase());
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
      rows.push({
        studentName,
        fatherName: fatherName || null,
        phone: phone || null,
        email: email || null,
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
        `No valid rows found. ${errors.slice(0, 3).join("; ")}`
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
    const msg = e instanceof Error ? e.message : "CSV import failed.";
    redirect(`/partner/students/import?error=${encodeURIComponent(msg)}`);
  }
}
