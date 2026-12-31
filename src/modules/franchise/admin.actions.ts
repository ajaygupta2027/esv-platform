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
import { applyCredit, createWallet, setFrozen } from "@/modules/wallet/service";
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

    // Payment fields
    const paymentMethod = String(formData.get("paymentMethod") ?? "PENDING");
    const utr = String(formData.get("utr") ?? "").trim();
    const applyOffer = formData.get("applyOffer") === "on";

    // Parse selectedCategories from formData (supports multiple inputs or JSON fallback)
    const rawCats = formData.getAll("registeredCategories").map((v) => String(v).trim()).filter(Boolean);
    const rawJson = String(formData.get("registeredCategoriesJson") ?? "").trim();
    const parsedJson = rawJson ? (JSON.parse(rawJson) as string[]) : [];
    const selectedCategories = rawCats.length > 0 ? rawCats : parsedJson;

    // Validate payment if method selected
    if (paymentMethod !== "PENDING" && paymentMethod !== "CASH" && utr.length < 4) {
      throw new Error("UPI/NEFT/IMPS ke liye UTR/ref number zaroori hai.");
    }

    await db.$transaction(async (tx) => {
      const fr = await tx.franchise.findUnique({ where: { id } });
      if (!fr) throw new Error("Application nahi mili.");
      if (!["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(fr.status)) {
        throw new Error("Ye application already decide ho chuki hai.");
      }

      const normalizedEmail = fr.ownerEmail.trim().toLowerCase();
      const existingUser = await tx.user.findUnique({ where: { email: normalizedEmail } });

      if (existingUser && existingUser.role === "FRANCHISE" && existingUser.franchiseId && existingUser.franchiseId !== id) {
        throw new Error("Owner email kisi dusre centre se linked hai.");
      }
      if (existingUser && existingUser.role !== "FRANCHISE") {
        throw new Error("Owner email par student/admin account hai.");
      }

      const n = await nextSerial(`FR-${year}`, tx);
      const code = formatSerial("FR", year, n);

      // Calculate validity dates
      const validityDays = Number((await tx.appSetting.findUnique({ where: { key: "AFFILIATION_VALIDITY_DAYS" } }))?.value ?? 365);
      const validFrom = new Date();
      const validUntil = new Date(validFrom.getTime() + validityDays * 24 * 60 * 60 * 1000);

      await tx.franchise.update({
        where: { id },
        data: {
          status: "APPROVED",
          code,
          ownerEmail: normalizedEmail,
          reviewNote: null,
          renewalStatus: "CURRENT",
          renewalDueAt: validUntil,
          affiliationValidFrom: validFrom,
          affiliationValidTo: validUntil,
          registeredCategories: selectedCategories,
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

      // Handle payment & wallet credit
      if (paymentMethod !== "PENDING") {
        const initialFeePaise = Number((await tx.appSetting.findUnique({ where: { key: "INITIAL_FEE_DISPLAY" } }))?.value ?? 1999) * 100;
        const offerBonusPaise = applyOffer
          ? Number((await tx.appSetting.findUnique({ where: { key: "OFFER_WALLET_BONUS_PAISE" } }))?.value ?? 0)
          : 0;
        const totalCreditPaise = initialFeePaise + offerBonusPaise;

        const orderId = formatSerial("MAN", year, await nextSerial(`MAN-${year}`, tx));

        await tx.payment.create({
          data: {
            walletId: (await tx.wallet.findUnique({ where: { franchiseId: id } }))!.id,
            provider: "MANUAL",
            orderId,
            paymentId: utr || `CASH-${Date.now()}`,
            amountPaise: initialFeePaise,
            status: "CAPTURED",
            webhookRaw: {
              method: paymentMethod,
              utr,
              paidOn: new Date().toISOString(),
              approvedBy: userId,
              offerApplied: applyOffer,
              offerBonusPaise,
            },
          },
        });

        const wallet = await tx.wallet.findUnique({ where: { franchiseId: id } });
        if (wallet) {
          await applyCredit(tx, wallet, totalCreditPaise, "MANUAL", orderId, {
            method: paymentMethod,
            utr,
            initialFee: initialFeePaise,
            offerBonus: offerBonusPaise,
          });
        }
      }
    });

    const fr = await db.franchise.findUnique({
      where: { id },
      select: { code: true, ownerEmail: true, ownerName: true, instituteName: true },
    });

    await logAudit(userId, "franchise.approved", "Franchise", id, {
      code: fr?.code,
      paymentMethod,
      offerApplied: applyOffer,
    });
    await emit("franchise.approved", { franchiseId: id, code: fr?.code });

    if (fr) {
      await sendMail(
        fr.ownerEmail,
        `EduSkillVision centre approval - ${fr.code}`,
        `<p>Namaste ${fr.ownerName},</p>
         <p><b>${fr.instituteName}</b> ab ESV affiliated centre hai. Centre code: <b>${fr.code}</b></p>
         <p>Partner login: https://eduskillvision.com/login<br/>Email: ${fr.ownerEmail}<br/>Temporary password: <code>${tempPassword}</code></p>
         <p>Pehle login par password badal lein. Wallet recharge karne ke baad certificates generate kar sakte hain.</p>
         ${applyOffer ? '<p><b>Offer Applied:</b> Aapke wallet me bonus credit add ho gaya hai.</p>' : ""}`,
      );
    }
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    redirect(failUrl(id, e));
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/franchises");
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

export async function updateFranchiseAction(formData: FormData) {
  const id = String(formData.get("id"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const instituteName = String(formData.get("instituteName") ?? "").trim();
    const ownerName = String(formData.get("ownerName") ?? "").trim();
    const ownerEmail = String(formData.get("ownerEmail") ?? "").trim().toLowerCase();
    const ownerPhone = String(formData.get("ownerPhone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const state = String(formData.get("state") ?? "").trim();

    if (instituteName.length < 3) throw new Error("Institute name kam se kam 3 characters ka hona chahiye.");
    if (ownerName.length < 3) throw new Error("Owner name kam se kam 3 characters ka hona chahiye.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ownerEmail)) throw new Error("Valid email bharein.");
    if (!/^[6-9]\d{9}$/.test(ownerPhone)) throw new Error("10-digit mobile number bharein.");
    if (address.length < 10) throw new Error("Address kam se kam 10 characters ka hona chahiye.");
    if (city.length < 2 || state.length < 2) throw new Error("City aur state bharein.");

    // Email uniqueness check (exclude current franchise's primary user)
    const existingUser = await db.user.findFirst({
      where: { email: ownerEmail, franchiseId: { not: id } },
      select: { id: true },
    });
    if (existingUser) throw new Error("Ye email kisi dusre centre se linked hai.");

    const fr = await db.franchise.findUnique({ where: { id } });
    if (!fr) throw new Error("Franchise nahi mila.");

    await db.$transaction(async (tx) => {
      await tx.franchise.update({
        where: { id },
        data: { instituteName, ownerName, ownerEmail, ownerPhone, address, city, state },
      });
      // Primary owner user ka email bhi sync karo
      const ownerUser = await tx.user.findFirst({
        where: { franchiseId: id, email: fr.ownerEmail.toLowerCase() },
        select: { id: true },
      });
      if (ownerUser) {
        await tx.user.update({
          where: { id: ownerUser.id },
          data: { email: ownerEmail, name: ownerName, phone: ownerPhone },
        });
      }
    });

    await logAudit(userId, "franchise.updated", "Franchise", id, {
      instituteName,
      ownerEmail,
    });
    await emit("franchise.updated", { franchiseId: id, instituteName });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Update fail hua.";
    redirect(`/admin/franchises/${id}/edit?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/franchises");
  revalidatePath(`/admin/franchises/${id}`);
  redirect(`/admin/franchises/${id}/edit?ok=saved`);
}

export async function addFranchiseUserAction(formData: FormData) {
  const franchiseId = String(formData.get("franchiseId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const name = String(formData.get("name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const role = String(formData.get("role") ?? "FRANCHISE");

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Valid email bharein.");
    if (name.length < 3) throw new Error("Naam kam se kam 3 characters ka hona chahiye.");
    if (phone && !/^[6-9]\d{9}$/.test(phone)) throw new Error("Mobile number galat hai.");
    if (!["FRANCHISE", "FRANCHISE_ADMIN"].includes(role)) throw new Error("Role galat hai.");

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) throw new Error("Ye email pehle se registered hai.");

    const fr = await db.franchise.findUnique({ where: { id: franchiseId } });
    if (!fr) throw new Error("Franchise nahi mila.");

    const tempPassword = randomBytes(9).toString("base64url");
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    await db.user.create({
      data: {
        role: role as any,
        name,
        email,
        phone: phone || null,
        franchiseId,
        passwordHash,
        isActive: true,
      },
    });

    await logAudit(userId, "franchise.user_added", "Franchise", franchiseId, { email, role });

    await sendMail(
      email,
      `EduSkillVision: Aapka centre account ban gaya — ${fr.instituteName}`,
      `<p>Namaste ${name},</p>
       <p>Aapko <b>${fr.instituteName}</b> (${fr.code}) ke liye portal access mila hai.</p>
       <p>Role: ${role}<br/>Login: https://eduskillvision.com/login<br/>Email: ${email}<br/>Temporary password: <b>${tempPassword}</b></p>
       <p>Pehle login par password badal lein.</p>`,
    );
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "User add nahi hua.";
    redirect(`/admin/franchises/${franchiseId}/users?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/admin/franchises/${franchiseId}/users`);
  redirect(`/admin/franchises/${franchiseId}/users?ok=user-added`);
}

export async function removeFranchiseUserAction(formData: FormData) {
  const franchiseId = String(formData.get("franchiseId"));
  const targetUserId = String(formData.get("targetUserId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");

    const fr = await db.franchise.findUnique({ where: { id: franchiseId } });
    if (!fr) throw new Error("Franchise nahi mila.");

    const target = await db.user.findUnique({ where: { id: targetUserId } });
    if (!target || target.franchiseId !== franchiseId) throw new Error("User is franchise se linked nahi hai.");

    // Primary owner ko remove nahi kar sakte
    if (target.email?.toLowerCase() === fr.ownerEmail.toLowerCase()) {
      throw new Error("Primary owner ko remove nahi kar sakte. Pehle ownership transfer karein.");
    }

    await db.user.update({ where: { id: targetUserId }, data: { isActive: false } });
    await logAudit(userId, "franchise.user_removed", "Franchise", franchiseId, { email: target.email });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "User remove nahi hua.";
    redirect(`/admin/franchises/${franchiseId}/users?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/admin/franchises/${franchiseId}/users`);
  redirect(`/admin/franchises/${franchiseId}/users?ok=user-removed`);
}

export async function approveRenewalAction(formData: FormData) {
  const invoiceId = String(formData.get("invoiceId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");
    const invoice = await db.renewalInvoice.findUnique({
      where: { id: invoiceId },
      include: { franchise: { select: { id: true, code: true, ownerEmail: true, ownerName: true, instituteName: true } } },
    });
    if (!invoice || invoice.status !== "PENDING") throw new Error("Invoice nahi mila ya already processed.");

    const validityDays = Number((await db.appSetting.findUnique({ where: { key: "AFFILIATION_VALIDITY_DAYS" } }))?.value ?? 365);
    const newValidTo = new Date();
    newValidTo.setDate(newValidTo.getDate() + validityDays);

    await db.$transaction(async (tx) => {
      await tx.renewalInvoice.update({
        where: { id: invoice.id },
        data: { status: "PAID", approvedBy: userId, approvedAt: new Date() },
      });
      await tx.franchise.update({
        where: { id: invoice.franchiseId },
        data: {
          renewalStatus: "CURRENT",
          renewalDueAt: newValidTo,
          affiliationValidTo: newValidTo,
        },
      });
    });

    await logAudit(userId, "renewal.approved", "RenewalInvoice", invoiceId, {
      franchiseId: invoice.franchiseId,
      validUntil: newValidTo,
    });
    await emit("renewal.approved", { franchiseId: invoice.franchiseId, validUntil: newValidTo.toISOString() });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Renewal approve nahi hua.";
    redirect(`/admin/renewals?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/renewals");
  redirect("/admin/renewals?ok=approved");
}

export async function approveCategoryRequestAction(formData: FormData) {
  const requestId = String(formData.get("requestId"));
  try {
    const { userId } = await requireRoles("SUPER_ADMIN", "ADMIN");

    const request = await db.franchiseCategoryRequest.findUnique({
      where: { id: requestId },
      include: {
        franchise: {
          select: {
            id: true,
            code: true,
            instituteName: true,
            ownerEmail: true,
            registeredCategories: true,
            wallet: { select: { id: true, balancePaise: true } },
          },
        },
        category: { select: { name: true } },
      },
    });

    if (!request || request.status !== "PENDING") throw new Error("Request nahi mili ya already processed.");

    await db.$transaction(async (tx) => {
      // Deduct fee from wallet
      const wallet = await tx.wallet.findUnique({ where: { id: request.franchise.wallet!.id } });
      if (!wallet || wallet.balancePaise < request.feePaise) {
        throw new Error("Wallet balance insufficient.");
      }
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balancePaise: { decrement: request.feePaise }, version: { increment: 1 } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "DEBIT",
          amountPaise: request.feePaise,
          balanceAfterPaise: wallet.balancePaise - request.feePaise,
          refType: "CATEGORY_ADD",
          refId: requestId,
          meta: { categoryName: request.category.name },
        },
      });

      // Add category to franchise
      const currentCats = (request.franchise.registeredCategories as string[]) ?? [];
      await tx.franchise.update({
        where: { id: request.franchiseId },
        data: { registeredCategories: [...currentCats, request.categoryId] },
      });

      // Mark request approved
      await tx.franchiseCategoryRequest.update({
        where: { id: requestId },
        data: { status: "APPROVED", approvedBy: userId, approvedAt: new Date() },
      });
    });

    await logAudit(userId, "category_request.approved", "FranchiseCategoryRequest", requestId, {
      franchiseId: request.franchiseId,
      categoryName: request.category.name,
      feePaise: request.feePaise,
    });

    await emit("category.approved", {
      franchiseId: request.franchiseId,
      categoryName: request.category.name,
      ownerEmail: request.franchise.ownerEmail,
    });
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    const msg = e instanceof Error ? e.message : "Approval fail hua.";
    redirect(`/admin/category-requests?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/admin/category-requests");
  redirect("/admin/category-requests?ok=approved");
}

export async function rejectCategoryRequestAction(formData: FormData) {
  await requireRoles("SUPER_ADMIN", "ADMIN");
  const requestId = String(formData.get("requestId") ?? "");
  if (!requestId) throw new Error("Request ID missing.");

  await db.franchiseCategoryRequest.update({
    where: { id: requestId },
    data: { status: "REJECTED" },
  });

  revalidatePath("/admin/category-request");
  revalidatePath("/admin/category-requests");
}
