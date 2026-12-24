"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function saveCourseAction(formData: FormData) {
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim().toUpperCase();
  const durationMonths = Number(formData.get("durationMonths"));
  const active = formData.get("active") === "on";
  const back = id ? `/admin/courses/${id}/edit` : "/admin/courses/new";

  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (title.length < 3) throw new Error("Course title sahi bharein.");
    if (!category) {
      throw new Error("Category bharein (jaise COMPUTER, BEAUTY, TRADE).");
    }
    if (
      !Number.isInteger(durationMonths) ||
      durationMonths < 1 ||
      durationMonths > 36
    ) {
      throw new Error("Duration 1-36 months ke beech honi chahiye.");
    }

    const slug = slugify(title);
    const clash = await db.course.findFirst({
      where: { slug, NOT: id ? { id } : undefined },
    });
    if (clash) throw new Error("Is title se course already exist karta hai.");

    if (id) {
      await db.course.update({
        where: { id },
        data: { title, category, slug, durationMonths, active },
      });
      await logAudit(userId, "course.updated", "Course", id, { title });
    } else {
      const created = await db.course.create({
        data: { title, category, slug, durationMonths, active: true },
      });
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
