"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";
import { isStorageConfigured, putPublicObject } from "@/lib/infra/storage";

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export async function createCategoryAction(formData: FormData) {
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const icon = String(formData.get("icon") ?? "").trim();
    const order = Number(formData.get("order") ?? 0);
    const image = formData.get("image");

    if (name.length < 2) throw new Error("Category name kam se kam 2 characters ka hona chahiye.");

    const slug = slugify(name);
    const existing = await db.category.findUnique({ where: { slug } });
    if (existing) throw new Error("Ye category pehle se exist karti hai.");

    let imageKey: string | null = null;
    if (image instanceof File && image.size > 0) {
      if (!isStorageConfigured()) throw new Error("Storage configure nahi hai.");
      if (image.size > 2 * 1024 * 1024) throw new Error("Image 2MB se chhoti honi chahiye.");
      if (!["image/png", "image/jpeg", "image/svg+xml"].includes(image.type))
        throw new Error("Sirf PNG/JPG/SVG allowed hai.");
      const ext = image.type === "image/svg+xml" ? "svg" : image.type === "image/png" ? "png" : "jpg";
      imageKey = `categories/${slug}.${ext}`;
      await putPublicObject(imageKey, Buffer.from(await image.arrayBuffer()), image.type);
    }

    const created = await db.category.create({
      data: { name, slug, description: description || null, icon: icon || null, order, imageKey },
    });
    await logAudit(userId, "category.created", "Category", created.id, { name });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Category create nahi hui.";
    redirect(`/admin/categories/new?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/categories");
  redirect("/admin/categories?ok=created");
}

export async function updateCategoryAction(formData: FormData) {
  const id = String(formData.get("id"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const icon = String(formData.get("icon") ?? "").trim();
    const order = Number(formData.get("order") ?? 0);
    const active = formData.get("active") === "on";
    const image = formData.get("image");

    if (name.length < 2) throw new Error("Category name kam se kam 2 characters ka hona chahiye.");

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) throw new Error("Category nahi mili.");

    const slug = slugify(name);
    const slugClash = await db.category.findFirst({ where: { slug, NOT: { id } } });
    if (slugClash) throw new Error("Ye slug kisi aur category ka hai.");

    let imageKey = existing.imageKey;
    if (image instanceof File && image.size > 0) {
      if (!isStorageConfigured()) throw new Error("Storage configure nahi hai.");
      if (image.size > 2 * 1024 * 1024) throw new Error("Image 2MB se chhoti honi chahiye.");
      if (!["image/png", "image/jpeg", "image/svg+xml"].includes(image.type))
        throw new Error("Sirf PNG/JPG/SVG allowed hai.");
      const ext = image.type === "image/svg+xml" ? "svg" : image.type === "image/png" ? "png" : "jpg";
      imageKey = `categories/${slug}.${ext}`;
      await putPublicObject(imageKey, Buffer.from(await image.arrayBuffer()), image.type);
    }

    await db.category.update({
      where: { id },
      data: { name, slug, description: description || null, icon: icon || null, order, active, imageKey },
    });
    await logAudit(userId, "category.updated", "Category", id, { name, active });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Update fail hua.";
    redirect(`/admin/categories/${id}/edit?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/categories");
  redirect(`/admin/categories/${id}/edit?ok=saved`);
}

export async function createSubCategoryAction(formData: FormData) {
  const categoryId = String(formData.get("categoryId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const order = Number(formData.get("order") ?? 0);

    if (name.length < 2) throw new Error("Sub-category name kam se kam 2 characters ka hona chahiye.");

    const slug = slugify(name);
    const existing = await db.subCategory.findUnique({ where: { categoryId_slug: { categoryId, slug } } });
    if (existing) throw new Error("Ye sub-category pehle se exist karti hai.");

    const created = await db.subCategory.create({
      data: { categoryId, name, slug, description: description || null, order },
    });
    await logAudit(userId, "subcategory.created", "SubCategory", created.id, { name, categoryId });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Sub-category create nahi hui.";
    redirect(`/admin/categories/${categoryId}/edit?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/admin/categories/${categoryId}/edit`);
  redirect(`/admin/categories/${categoryId}/edit?ok=subcat-created`);
}

export async function updateSubCategoryAction(formData: FormData) {
  const id = String(formData.get("id"));
  const categoryId = String(formData.get("categoryId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const order = Number(formData.get("order") ?? 0);
    const active = formData.get("active") === "on";

    if (name.length < 2) throw new Error("Name kam se kam 2 characters ka hona chahiye.");

    const existing = await db.subCategory.findUnique({ where: { id } });
    if (!existing || existing.categoryId !== categoryId) throw new Error("Sub-category nahi mili.");

    const slug = slugify(name);
    const slugClash = await db.subCategory.findFirst({
      where: { categoryId, slug, NOT: { id } },
    });
    if (slugClash) throw new Error("Ye slug pehle se use ho raha hai.");

    await db.subCategory.update({
      where: { id },
      data: { name, slug, description: description || null, order, active },
    });
    await logAudit(userId, "subcategory.updated", "SubCategory", id, { name, active });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Update fail hua.";
    redirect(`/admin/categories/${categoryId}/edit?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/admin/categories/${categoryId}/edit`);
  redirect(`/admin/categories/${categoryId}/edit?ok=subcat-saved`);
}


export async function quickCreateSubCategoryAction(formData: FormData) {
  const categoryId = String(formData.get("categoryId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const redirectBack = String(formData.get("redirectBack") ?? "/admin/courses/new");

  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (name.length < 2) throw new Error("Name kam se kam 2 characters ka hona chahiye.");
    if (!categoryId) throw new Error("Category select karein.");

    const slug = slugify(name);
    const existing = await db.subCategory.findUnique({
      where: { categoryId_slug: { categoryId, slug } },
    });
    if (existing) {
      // Already exists — redirect back with its ID
      redirect(`${redirectBack}?subCategoryId=${existing.id}&ok=subcat-exists`);
    }

    const created = await db.subCategory.create({
      data: { categoryId, name, slug, description: null, order: 0, active: true },
    });
    await logAudit(userId, "subcategory.quick_created", "SubCategory", created.id, { name, categoryId });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Sub-category create nahi hui.";
    redirect(`${redirectBack}?error=${encodeURIComponent(msg)}`);
  }
  redirect(`${redirectBack}?subCategoryId=${String(
    await db.subCategory.findFirst({ where: { categoryId, name } }).then((r) => r?.id ?? "")
  )}&ok=subcat-created`);
}


export async function deleteSubCategoryAction(formData: FormData) {
  const id = String(formData.get("id"));
  const categoryId = String(formData.get("categoryId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const sub = await db.subCategory.findUnique({
      where: { id },
      include: { _count: { select: { courses: true } } },
    });
    if (!sub || sub.categoryId !== categoryId) throw new Error("Sub-category nahi mili.");
    if (sub._count.courses > 0) {
      throw new Error(`Delete nahi kar sakte: ${sub._count.courses} courses is sub-category se linked hain. Pehle courses ko doosri sub-category me move karein.`);
    }

    await db.subCategory.delete({ where: { id } });
    await logAudit(userId, "subcategory.deleted", "SubCategory", id, { name: sub.name });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Delete fail hua.";
    redirect(`/admin/categories/${categoryId}/edit?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/admin/categories/${categoryId}/edit`);
  redirect(`/admin/categories/${categoryId}/edit?ok=subcat-deleted`);
}