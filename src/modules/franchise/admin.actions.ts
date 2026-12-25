"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { nextSerial, formatSerial } from "@/lib/serial";
import { logAudit } from "@/lib/infra/audit";
import { sendMail } from "@/lib/infra/mail";
import { emit } from "@/modules/notification/service";
import { createWallet, setFrozen } from "@/modules/wallet/service";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";

function failUrl(id: string, e: unknown): string {
  const msg = e instanceof Error ? e.message : "Kuch galat ho gaya.";
  return `/admin/applications/${id}?error=${encodeURIComponent(msg)}`;
}

export async function setUnderReviewAction(formData: FormData) {
  const id = String(formData.get("id"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const updated = await db.franchise.updateMany({
      where: { id, status: "SUBMITTED" },
      data: { status: "UNDER_REVIEW" },
    });

    if (updated.count === 0) {
      throw new Error("Application already review me hai ya decide ho chuki hai.");
    }

    await logAudit(userId, "franchise.under_review", "Franchise", id);
    await emit("franchise.under_review", { franchiseId: id });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    redirect(failUrl(id, e));
  }

  revalidatePath("/admin/applications");
  redirect(`/admin/applications/${id}?ok=under-review`);
}

export async function approveApplicationAction(formData: FormData) {
  const id = String(formData.get("id"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const year = new Date().getFullYear();
    const tempPassword = randomBytes(9).toString("base64url");
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    await db.$transaction(async (tx) => {
      const fr = await tx.franchise.findUnique({ where: { id } });
      if (!fr) throw new Error("Application nahi mili.");

      if (!["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(fr.status)) {
        throw new Error("Ye application already decide ho chuki hai.");
      }

      const normalizedEmail = fr.ownerEmail.trim().toLowerCase();
      if (!normalizedEmail) {
        throw new Error("Owner email missing hai.");
      }

      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (
        existingUser &&
        existingUser.role === "FRANCHISE" &&
        existingUser.franchiseId &&
        existingUser.franchiseId !== id
      ) {
        throw new Error(
          "Owner email kisi dusre centre se linked hai — alag email use karein."
        );
      }

      if (existingUser && existingUser.role !== "FRANCHISE") {
        throw new Error(
          "Owner email par student/admin account hai — support se contact karein."
        );
      }

      const n = await nextSerial(`FR-${year}`, tx);
      const code = formatSerial("FR", year, n);

      await tx.franchise.update({
        where: { id },
        data: {
          status: "APPROVED",
          code,
          ownerEmail: normalizedEmail,
          reviewNote: null,
        },
      });

      await createWallet(id, tx);

      if (!existingUser) {
        await tx.user.create({
          data: {
            role: "FRANCHISE",
            name: fr.ownerName,
            email: normalizedEmail,
            phone: fr.ownerPhone,
            franchiseId: id,
            passwordHash,
            isActive: true,
          },
        });
      } else {
        await tx.user.update({
          where: { id: existingUser.id },
          data: {
            role: "FRANCHISE",
            name: fr.ownerName,
            phone: fr.ownerPhone,
            franchiseId: id,
            passwordHash,
            isActive: true,
          },
        });
      }
    });

    const fr = await db.franchise.findUnique({
      where: { id },
      select: {
        code: true,
        ownerEmail: true,
        ownerName: true,
        instituteName: true,
      },
    });

    await logAudit(userId, "franchise.approved", "Franchise", id, {
      code: fr?.code,
    });
    await emit("franchise.approved", { franchiseId: id, code: fr?.code });

    // TEMP invite mail — Phase 5 worker template-based bhejega (ADR-006)
    if (fr) {
      await sendMail(
        fr.ownerEmail,
        `EduSkillVision centre approval - ${fr.code}`,
        `<p>Namaste ${fr.ownerName},</p>
         <p><b>${fr.instituteName}</b> ab ESV affiliated centre hai. Centre code: <b>${fr.code}</b></p>
         <p>Partner login: https://eduskillvision.com/login<br/>Email: ${fr.ownerEmail}<br/>Temporary password: <code style="white-space:nowrap">${tempPassword}</code></p>
         <p>Pehle login par password badal lein. Wallet recharge karne ke baad certificates generate kar sakte hain.</p>`
      );
    }
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    redirect(failUrl(id, e));
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/franchises");
  revalidatePath("/partner");
  redirect(`/admin/applications/${id}?ok=approved`);
}

export async function decideApplicationAction(formData: FormData) {
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision")); // REJECTED | CHANGES_REQUESTED
  const reason = String(formData.get("reason") ?? "").trim();

  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (reason.length < 10) {
      throw new Error("Reason kam se kam 10 characters ka likhein.");
    }
    if (!["REJECTED", "CHANGES_REQUESTED"].includes(decision)) {
      throw new Error("Galat decision.");
    }

    const updated = await db.franchise.updateMany({
      where: {
        id,
        status: { in: ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"] },
      },
      data: {
        status: decision as "REJECTED" | "CHANGES_REQUESTED",
        reviewNote: reason,
      },
    });

    if (updated.count === 0) {
      throw new Error("Application already decide ho chuki hai.");
    }

    await logAudit(userId, `franchise.${decision.toLowerCase()}`, "Franchise", id, {
      reason,
    });
    await emit(
      `franchise.${decision === "REJECTED" ? "rejected" : "changes_requested"}`,
      { franchiseId: id, reason }
    );
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    redirect(failUrl(id, e));
  }

  revalidatePath("/admin/applications");
  redirect(`/admin/applications/${id}?ok=${decision.toLowerCase()}`);
}

export async function setFranchiseFrozenAction(formData: FormData) {
  const id = String(formData.get("id"));
  const freeze = formData.get("freeze") === "1";

  try {
    const { userId } = await requireRoles("SUPER_ADMIN"); // suspend sirf super admin
    const fr = await db.franchise.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!fr || (fr.status !== "APPROVED" && freeze)) {
      throw new Error("Sirf approved centre suspend ho sakti hai.");
    }

    await db.$transaction(async (tx) => {
      await tx.franchise.update({
        where: { id },
        data: { status: freeze ? "SUSPENDED" : "APPROVED" },
      });
      await setFrozen(id, freeze, tx);
    });

    await logAudit(
      userId,
      freeze ? "franchise.suspended" : "franchise.reactivated",
      "Franchise",
      id
    );
    await emit(freeze ? "franchise.suspended" : "franchise.reactivated", {
      franchiseId: id,
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Kuch galat ho gaya.";
    redirect(`/admin/franchises/${id}?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/admin/franchises");
  revalidatePath(`/admin/franchises/${id}`);
  revalidatePath("/partner");
  redirect(`/admin/franchises/${id}?ok=${freeze ? "suspended" : "reactivated"}`);
}
