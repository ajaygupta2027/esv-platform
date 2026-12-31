"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";
import { nextSerial, formatSerial } from "@/lib/serial";
import { logAudit } from "@/lib/infra/audit";
import { requireRoles } from "@/modules/auth/guard";
import { emit } from "@/modules/notification/service";
import { putPublicObject, publicUrl } from "@/lib/infra/storage";
import { applyDebit, applyReversal } from "@/modules/wallet/service";
import { getActivePrice } from "@/modules/settings/service";
import { renderStudentCertPdf } from "./render";
import type { CertRenderData } from "./types";

const HEAD_OFFICE =
  "Flat 04, Near Sai Mandir, Gandhinagar, Ambikapur, Surguja (C.G.) 497001";

export async function issueCertificateAction(formData: FormData) {
  const enrollmentId = String(formData.get("enrollmentId"));

  try {
    const { userId } = await requireRoles("FRANCHISE");
    const me = await db.user.findUnique({
      where: { id: userId },
      select: { franchiseId: true },
    });
    const year = new Date().getFullYear();

    const enrollment = await db.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        student: true,
        course: true,
        certificate: { select: { id: true } },
        franchise: {
          select: {
            id: true,
            code: true,
            instituteName: true,
            ownerName: true,
            status: true,
            wallet: true,
          },
        },
      },
    });

    if (!enrollment || enrollment.franchiseId !== me?.franchiseId) {
      throw new Error("Enrollment not found.");
    }
    if (enrollment.certificate) {
      throw new Error("A certificate has already been issued for this enrollment.");
    }
    if (enrollment.franchise.status !== "APPROVED") {
      throw new Error("Centre is not in APPROVED status.");
    }

    const price = await getActivePrice();
    if (!price) {
      throw new Error("Active certificate price is missing. Contact HQ.");
    }

    const serial = formatSerial("ESV", year, await nextSerial(`CERT-${year}`));
    const enrollmentNo = formatSerial(
      "ESV/ENR",
      year,
      await nextSerial(`ENR-${year}`)
    );
    const verifyCode = randomBytes(9).toString("base64url").toUpperCase();
    const verifyUrl = `${env.APP_URL}/verify/${verifyCode}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 0,
      width: 320,
    });

    const badges = (
      await db.accreditation.findMany({
        where: { showOnCert: true },
        orderBy: { order: "asc" },
        select: { name: true, logoKey: true },
      })
    ).map((b) => ({ name: b.name, logoUrl: publicUrl(b.logoKey) }));

    const signers = [
      {
        name: enrollment.franchise.ownerName,
        title: "Center Co-ordinator",
      },
      { name: "Mr. Ajay Kumar Gupta", title: "Chief Executive Officer" },
    ];

    const data: CertRenderData = {
      serial,
      enrollmentNo,
      studentName: enrollment.student.name,
      fatherName: enrollment.student.fatherName,
      courseTitle: enrollment.course.title,
      grade: enrollment.grade,
      durationMonths: enrollment.durationMonths,
      franchiseCode: enrollment.franchise.code ?? "NA",
      franchiseName: enrollment.franchise.instituteName,
      issuedAt: new Date().toISOString(),
      verifyUrl,
      qrDataUrl,
      badges,
      signers,
      headOffice: HEAD_OFFICE,
    };

    const walletId = enrollment.franchise.wallet?.id;
    if (!walletId) throw new Error("Centre wallet not found.");

    // TX1: atomic debit + certificate row (pdfKey null) + enrollment update
    const certificateId = await db.$transaction(async (tx) => {
      const freshWallet = await tx.wallet.findUnique({
        where: { id: walletId },
      });
      if (!freshWallet) throw new Error("Centre wallet not found.");

      await applyDebit(tx, freshWallet, price.valuePaise, "CERTIFICATE", enrollmentId, {
        serial,
        pricePaise: price.valuePaise,
      });

      const cert = await tx.certificate.create({
        data: {
          kind: "STUDENT",
          serial,
          enrollmentNo,
          studentName: enrollment.student.name,
          studentSnapshot: {
            name: enrollment.student.name,
            fatherName: enrollment.student.fatherName,
            phone: enrollment.student.phone,
            email: enrollment.student.email,
          },
          courseSnapshot: {
            title: enrollment.course.title,
            category: enrollment.course.categoryId ?? null,
            durationMonths: enrollment.durationMonths,
            grade: enrollment.grade,
          },
          franchiseId: enrollment.franchiseId,
          franchiseCode: enrollment.franchise.code ?? "NA",
          badgesSnapshot: badges,
          signerSnapshot: signers,
          templateVersion: "v1",
          verifyCode,
          pdfKey: null,
          enrollmentId: enrollment.id,
        },
      });

      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: { enrollmentNo, status: "COMPLETED" },
      });

      return cert.id;
    });

    // Render + upload outside TX1; compensate on failure
    try {
      const pdfBuf = await renderStudentCertPdf(data);
      const key = `certs/${year}/${verifyCode}.pdf`;
      await putPublicObject(key, pdfBuf, "application/pdf");
      await db.certificate.update({
        where: { id: certificateId },
        data: { pdfKey: key },
      });
    } catch (renderErr) {
      console.error("[cert] render/upload failed, reversing:", renderErr);
      await db.$transaction(async (tx) => {
        await applyReversal(tx, walletId, price.valuePaise, enrollmentId, {
          serial,
          reason: "pdf-failed",
        });
        await tx.certificate.delete({ where: { id: certificateId } });
        await tx.enrollment.update({
          where: { id: enrollment.id },
          data: { status: "ENROLLED", enrollmentNo: null },
        });
      });
      throw new Error(
        "Certificate PDF generation or upload failed. The wallet fee has been reversed; please try again."
      );
    }

    await logAudit(userId, "certificate.issued", "Certificate", certificateId, {
      serial,
    });
    await emit("certificate.issued", {
      certificateId,
      serial,
      verifyCode,
      enrollmentId,
      studentPhone: enrollment.student.phone,
      studentEmail: enrollment.student.email,
    });
  } catch (e) {
    const msg =
      e instanceof Error ? e.message : "Unable to issue certificate.";
    redirect(`/partner/certificates?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath("/partner/certificates");
  revalidatePath("/partner/wallet");
  redirect("/partner/certificates?ok=issued");
}
