"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles, UnauthorizedError } from "@/modules/auth/guard";
import { emit } from "@/modules/notification/service";

export async function approveRenewalAction(formData: FormData) {
  const invoiceId = String(formData.get("invoiceId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const invoice = await db.renewalInvoice.findUnique({
      where: { id: invoiceId },
      include: { franchise: { select: { id: true, code: true, ownerEmail: true, ownerName: true, instituteName: true } } },
    });
    if (!invoice || invoice.status !== "PENDING") throw new Error("Invoice nahi mila ya already processed.");

    await db.$transaction(async (tx) => {
      await tx.renewalInvoice.update({
        where: { id: invoice.id },
        data: { status: "PAID", approvedBy: userId, approvedAt: new Date() },
      });
      await tx.franchise.update({
        where: { id: invoice.franchiseId },
        data: {
          renewalStatus: "CURRENT",
          renewalDueAt: invoice.validUntil,
          affiliationValidTo: invoice.validUntil,
          affiliationValidFrom: invoice.validFrom,
        },
      });
    });

    await logAudit(userId, "renewal.approved", "RenewalInvoice", invoiceId, {
      franchiseId: invoice.franchiseId, validUntil: invoice.validUntil,
    });
    await emit("renewal.approved", {
      franchiseId: invoice.franchiseId,
      instituteName: invoice.franchise.instituteName,
      code: invoice.franchise.code,
      validUntil: invoice.validUntil.toISOString(),
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Renewal approve nahi hua.";
    redirect(`/admin/renewals?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/renewals");
  redirect("/admin/renewals?ok=approved");
}

export async function rejectRenewalAction(formData: FormData) {
  const invoiceId = String(formData.get("invoiceId"));
  const reason = String(formData.get("reason") ?? "").trim();
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    if (reason.length < 5) throw new Error("Reason kam se kam 5 characters ka likhein.");

    const invoice = await db.renewalInvoice.findUnique({ where: { id: invoiceId } });
    if (!invoice || invoice.status !== "PENDING") throw new Error("Invoice nahi mila ya already processed.");

    await db.renewalInvoice.update({
      where: { id: invoiceId },
      data: { status: "CANCELLED", approvedBy: userId, approvedAt: new Date() },
    });
    await logAudit(userId, "renewal.rejected", "RenewalInvoice", invoiceId, { reason });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Rejection fail hua.";
    redirect(`/admin/renewals?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/renewals");
  redirect("/admin/renewals?ok=rejected");
}


export async function createManualRenewalAction(formData: FormData) {
  const franchiseId = String(formData.get("franchiseId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const franchise = await db.franchise.findUnique({
      where: { id: franchiseId },
      select: { id: true, code: true, instituteName: true, ownerEmail: true, renewalDueAt: true, affiliationValidTo: true },
    });
    if (!franchise) throw new Error("Franchise nahi mila.");

    // Check existing pending
    const existing = await db.renewalInvoice.findFirst({
      where: { franchiseId, status: "PENDING" },
    });
    if (existing) throw new Error("Is franchise ka ek pending invoice already hai.");

    const renewalFeeSetting = await db.appSetting.findUnique({ where: { key: "AFFILIATION_RENEWAL_FEE" } });
    const amountPaise = renewalFeeSetting ? Number(renewalFeeSetting.value) : 99900;
    const validityDays = Number((await db.appSetting.findUnique({ where: { key: "AFFILIATION_VALIDITY_DAYS" } }))?.value ?? 365);

    const validFrom = franchise.renewalDueAt ?? franchise.affiliationValidTo ?? new Date();
    const validUntil = new Date(validFrom.getTime() + validityDays * 24 * 60 * 60 * 1000);

    await db.renewalInvoice.create({
      data: {
        franchiseId,
        amountPaise,
        status: "PENDING",
        paymentMethod: "ADMIN_CREATED",
        paymentId: `ADMIN-${Date.now()}`,
        validFrom,
        validUntil,
      },
    });

    await logAudit(userId, "renewal.manual_created", "RenewalInvoice", franchiseId, {
      amountPaise, validUntil: validUntil.toISOString(),
    });
    await emit("renewal.manual_created", {
      franchiseId,
      instituteName: franchise.instituteName,
      code: franchise.code,
      ownerEmail: franchise.ownerEmail,
      amountPaise,
      validUntil: validUntil.toISOString(),
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Manual renewal create nahi hua.";
    redirect(`/admin/renewals?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/renewals");
  redirect("/admin/renewals?ok=manual-invoice-created");
}