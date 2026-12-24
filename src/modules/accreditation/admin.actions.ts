"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import {
  isStorageConfigured,
  putPrivateObject,
  publicUrl,
} from "@/lib/infra/storage";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";

const MAX_LOGO_BYTES = 1024 * 1024;

export async function saveAccreditationAction(formData: FormData) {
  const id = formData.get("id") ? String(formData.get("id")) : null;
  const name = String(formData.get("name") ?? "").trim();
  const certNo = String(formData.get("certNo") ?? "").trim() || null;
  const order = Number(formData.get("order") || 0);
  const showOnCert = formData.get("showOnCert") === "on";
  const validFrom = String(formData.get("validFrom") || "") || null;
  const validTo = String(formData.get("validTo") || "") || null;
  const logo = formData.get("logo");
  const back = id
    ? `/admin/accreditations/${id}/edit`
    : "/admin/accreditations/new";

  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (name.length < 3) {
      throw new Error("Registration/accreditation ka naam sahi bharein.");
    }

    let logoKey: string | undefined;
    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_BYTES) {
        throw new Error("Logo 1MB se chhota hona chahiye.");
      }
      if (!["image/svg+xml", "image/png"].includes(logo.type)) {
        throw new Error("Logo SVG ya PNG me dein.");
      }
      if (!isStorageConfigured()) {
        throw new Error(
          "Storage configure nahi hai — logo upload abhi possible nahi."
        );
      }
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const ext = logo.type === "image/svg+xml" ? "svg" : "png";
      logoKey = `accreditations/${slug}.${ext}`;
      await putPrivateObject(
        logoKey,
        Buffer.from(await logo.arrayBuffer()),
        logo.type
      );
    }

    if (id) {
      await db.accreditation.update({
        where: { id },
        data: {
          name,
          certNo,
          order,
          showOnCert,
          ...(logoKey ? { logoKey } : {}),
          validFrom: validFrom ? new Date(validFrom) : null,
          validTo: validTo ? new Date(validTo) : null,
        },
      });
      await logAudit(userId, "accreditation.updated", "Accreditation", id, {
        name,
      });
    } else {
      const key = name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .slice(0, 40);
      const created = await db.accreditation.create({
        data: {
          key,
          name,
          certNo,
          order,
          showOnCert,
          logoKey: logoKey ?? `accreditations/${key.toLowerCase()}.svg`,
          validFrom: validFrom ? new Date(validFrom) : null,
          validTo: validTo ? new Date(validTo) : null,
        },
      });
      await logAudit(userId, "accreditation.created", "Accreditation", created.id, {
        name,
      });
    }

    void publicUrl; // preview pages par use hota hai
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Kuch galat ho gaya.";
    redirect(`${back}?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/admin/accreditations");
  revalidatePath("/accreditations");
  redirect(
    id
      ? `/admin/accreditations/${id}/edit?ok=saved`
      : "/admin/accreditations?ok=created"
  );
}
