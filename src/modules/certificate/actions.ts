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
import { renderStudentCertPdf } from "./render";
import type { CertRenderData } from "./types";

const HEAD_OFFICE =
  "Flat 04, Near Sai Mandir, Gandhinagar, Ambikapur, Surguja (C.G.) 497001";

export async function issueCertificateAction(formData: FormData) {
  const enrollmentId = String(formData.get("enrollmentId"));
  try {
    const { userId } = await requireRoles("FRANCHISE");
    const me = await db.user.findUnique({ where: { id: userId }, select: { franchiseId: true } });
    const year = new Date().getFullYear();

    const enrollment = await db.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        student: true,
        course: { include: { category: true } },
        certificate: { select: { id: true } },
        franchise: {
          select: {
            id: true,
            code: true,
            instituteName: true,
            ownerName: true,
            status: true,
            wallet: true,
            registeredCategories: true,
          },
        },
      },
    });
    if (!enrollment || enrollment.franchiseId !== me?.franchiseId) throw new Error("Enrollment nahi mili.");
    if (enrollment.certificate) throw new Error("Is enrollment ka certificate pehle hi issue ho chuka hai.");
    if (enrollment.franchise.status !== "APPROVED") throw new Error("Centre approved status me nahi hai.");

    const registeredCats = Array.isArray(enrollment.franchise.registeredCategories)
      ? (enrollment.franchise.registeredCategories as string[])
      : [];
    if (enrollment.course.categoryId && !registeredCats.includes(enrollment.course.categoryId)) {
      throw new Error(`Aapka centre "${enrollment.course.category?.name}" category ke liye registered nahi hai.`);
    }

    const courseFeePaise = enrollment.course.totalFeePaise;
    if (courseFeePaise <= 0) throw new Error("Is course ki fee set nahi hai.");

    const serial = formatSerial("ESV", year, await nextSerial(`CERT-${year}`));
    const enrollmentNo = formatSerial("ESV/ENR", year, await nextSerial(`ENR-${year}`));
    const verifyCode = randomBytes(9).toString("base64url").toUpperCase();
    const verifyUrl = `${env.APP_URL}/verify/${verifyCode}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 0, width: 320 });

    const badges = (
      await db.accreditation.findMany({
        where: { showOnCert: true },
        orderBy: { order: "asc" },
        select: { name: true, logoKey: true },
      })
    ).map((b) => ({ name: b.name, logoUrl: publicUrl(b.logoKey) }));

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
      signers: [
        { name: enrollment.franchise.ownerName, title: "Center Co-ordinator" },
        { name: "Mr. Ajay Kumar Gupta", title: "Chief Executive Officer" },
      ],
      headOffice: HEAD_OFFICE,
    };

    const certificateId = await db.$transaction(async (tx) => {
      const freshWallet = await tx.wallet.findUnique({ where: { id: enrollment.franchise.wallet!.id } });
      if (!freshWallet) throw new Error("Wallet nahi mila.");
      await applyDebit(tx, freshWallet, courseFeePaise, "CERTIFICATE", enrollmentId, {
        courseId: enrollment.courseId,
        courseTitle: enrollment.course.title,
        categoryName: enrollment.course.category?.name,
        feePaise: courseFeePaise,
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
            categoryName: enrollment.course.category?.name,
            durationMonths: enrollment.durationMonths,
            grade: enrollment.grade,
            totalFeePaise: courseFeePaise,
          },
          franchiseId: enrollment.franchiseId,
          franchiseCode: enrollment.franchise.code ?? "NA",
          badgesSnapshot: badges,
          signerSnapshot: data.signers,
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

    try {
      const pdfBuf = await renderStudentCertPdf(data);
      const key = `certs/${year}/${verifyCode}.pdf`;
      await putPublicObject(key, pdfBuf, "application/pdf");
      await db.certificate.update({ where: { id: certificateId }, data: { pdfKey: key } });
    } catch (renderErr) {
      console.error("[cert] render/upload failed, reversing:", renderErr);
      await db.$transaction(async (tx) => {
        await applyReversal(tx, enrollment.franchise.wallet!.id, courseFeePaise, enrollmentId, {
          serial,
          reason: "pdf-failed",
        });
        await tx.certificate.delete({ where: { id: certificateId } });
        await tx.enrollment.update({
          where: { id: enrollment.id },
          data: { status: "ENROLLED", enrollmentNo: null },
        });
      });
      throw new Error("PDF generate/upload fail hua — wallet amount reverse kar diya gaya.");
    }

    await logAudit(userId, "certificate.issued", "Certificate", certificateId, { serial, courseFeePaise });
    await emit("certificate.issued", {
      certificateId,
      serial,
      verifyCode,
      enrollmentId,
      studentPhone: enrollment.student.phone,
      studentEmail: enrollment.student.email,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Certificate issue nahi hua.";
    redirect(`/partner/certificates?error=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/partner/certificates");
  redirect("/partner/certificates?ok=issued");
}
