"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";
import { emit } from "../notification/service";

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export async function saveCourseAction(formData: FormData) {
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const title = String(formData.get("title") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "") || null;
  const subCategoryId = String(formData.get("subCategoryId") ?? "") || null;
  const durationMonths = Number(formData.get("durationMonths"));
  const active = formData.get("active") === "on";
  const admissionFee = Number(formData.get("admissionFee") ?? 0);
  const certificateFee = Number(formData.get("certificateFee") ?? 0);
  const bagsFee = Number(formData.get("bagsFee") ?? 0);
  const penFee = Number(formData.get("penFee") ?? 0);
  const diaryFee = Number(formData.get("diaryFee") ?? 0);

  const back = id ? `/admin/courses/${id}/edit` : "/admin/courses/new";

  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (title.length < 3) throw new Error("Course title sahi bharein.");
    if (!categoryId) throw new Error("Category select karein.");
    if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 36)
      throw new Error("Duration 1–36 months ke beech honi chahiye.");

    const slug = slugify(title);
    const clash = await db.course.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
    if (clash) throw new Error("Is title se course already exist karta hai.");

    const totalFeePaise = Math.round((admissionFee + certificateFee + bagsFee + penFee + diaryFee) * 100);

    const data = {
      title,
      slug,
      durationMonths,
      active,
      categoryId,
      subCategoryId: subCategoryId || null,
      admissionFeePaise: Math.round(admissionFee * 100),
      certificateFeePaise: Math.round(certificateFee * 100),
      bagsFeePaise: Math.round(bagsFee * 100),
      penFeePaise: Math.round(penFee * 100),
      diaryFeePaise: Math.round(diaryFee * 100),
      totalFeePaise,
    };

    if (id) {
      await db.course.update({ where: { id }, data });
      await logAudit(userId, "course.updated", "Course", id, { title });
    } else {
      const created = await db.course.create({ data });
      await logAudit(userId, "course.created", "Course", created.id, { title });
    }
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Kuch galat ho gaya.";
    redirect(`${back}?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  redirect(id ? `/admin/courses/${id}/edit?ok=saved` : "/admin/courses?ok=created");
}



interface FeeUpdate {
  courseId: string;
  admissionFee: number;
  certificateFee: number;
  bagsFee: number;
  penFee: number;
  diaryFee: number;
}

export async function updateCourseFeesAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const categoryId = String(formData.get("categoryId") ?? "");
    const feesJson = String(formData.get("feesJson") ?? "[]");
    const note = String(formData.get("note") ?? "").trim();

    if (!categoryId) throw new Error("Category select karein.");

    let fees: FeeUpdate[];
    try {
      fees = JSON.parse(feesJson);
    } catch {
      throw new Error("Fee data invalid hai.");
    }

    if (!Array.isArray(fees) || fees.length === 0) {
      throw new Error("Kam se kam ek course ka fee update karein.");
    }

    // Validate each fee
    for (const f of fees) {
      if (!f.courseId) throw new Error("Course ID missing.");
      const values = [f.admissionFee, f.certificateFee, f.bagsFee, f.penFee, f.diaryFee];
      for (const v of values) {
        if (!Number.isFinite(v) || v < 0 || v > 1000000) {
          throw new Error(`Fee ₹0–₹10,00,000 ke beech honi chahiye.`);
        }
      }
    }

    const category = await db.category.findUnique({
      where: { id: categoryId },
      select: { name: true },
    });
    if (!category) throw new Error("Category nahi mili.");

    const updatedCourses: { title: string; oldTotal: number; newTotal: number }[] = [];

    await db.$transaction(async (tx) => {
      for (const f of fees) {
        const existing = await tx.course.findUnique({
          where: { id: f.courseId },
          select: { totalFeePaise: true, title: true, categoryId: true },
        });
        if (!existing || existing.categoryId !== categoryId) {
          throw new Error(`Course ${f.courseId} is category me nahi hai.`);
        }

        const newTotal = Math.round(
          (f.admissionFee + f.certificateFee + f.bagsFee + f.penFee + f.diaryFee) * 100
        );

        await tx.course.update({
          where: { id: f.courseId },
          data: {
            admissionFeePaise: Math.round(f.admissionFee * 100),
            certificateFeePaise: Math.round(f.certificateFee * 100),
            bagsFeePaise: Math.round(f.bagsFee * 100),
            penFeePaise: Math.round(f.penFee * 100),
            diaryFeePaise: Math.round(f.diaryFee * 100),
            totalFeePaise: newTotal,
          },
        });

        updatedCourses.push({
          title: existing.title,
          oldTotal: existing.totalFeePaise,
          newTotal,
        });
      }
    });

    await logAudit(userId, "course.fees.updated", "Category", categoryId, {
      categoryName: category.name,
      updatedCourses: updatedCourses.map((c) => ({
        title: c.title,
        old: c.oldTotal / 100,
        new: c.newTotal / 100,
      })),
      note,
    });

    // Notify all active franchises
    await emit("course.price.updated", {
      categoryId,
      categoryName: category.name,
      updatedCourses: updatedCourses.map((c) => ({
        title: c.title,
        oldPrice: c.oldTotal / 100,
        newPrice: c.newTotal / 100,
      })),
      note,
      changedBy: userId,
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Fee update fail hua.";
    redirect(`/admin/pricing?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/pricing");
  revalidatePath("/courses");
  redirect("/admin/pricing?ok=fees-updated");
}