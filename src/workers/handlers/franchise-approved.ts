// workers/handlers/franchise-approved.ts
import QRCode from "qrcode";
import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";
import { nextSerial, formatSerial } from "@/lib/serial";
import { putPublicObject, publicUrl } from "@/lib/infra/storage";
import {
  renderAffiliationCertPdf,
  type AffiliationRenderData,
} from "@/modules/certificate/render-affiliation";

const HEAD_OFFICE =
  "Head Office: Gandhinagar, Ambikapur, Surguja (C.G.) 497001";

function generateVerifyCode(byteLength = 9): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);

  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
    .toUpperCase();
}

export async function handleFranchiseApproved(
  payload: Record<string, unknown>
): Promise<void> {
  const franchiseId = String(payload.franchiseId ?? "");
  if (!franchiseId) throw new Error("franchise.approved: franchiseId missing");

  const franchise = await db.franchise.findUnique({
    where: { id: franchiseId },
    select: {
      id: true,
      code: true,
      status: true,
      affiliationCertId: true,
      instituteName: true,
      ownerName: true,
      address: true,
      city: true,
      state: true,
    },
  });

  if (!franchise) throw new Error("franchise.approved: franchise not found");
  if (franchise.affiliationCertId) return;
  if (franchise.status !== "APPROVED" || !franchise.code) {
    throw new Error("franchise not in APPROVED state");
  }

  const year = new Date().getFullYear();
  const serial = formatSerial("ESV/FR", year, await nextSerial(`AFF-${year}`));
  const verifyCode = generateVerifyCode(9);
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

  const issuedAt = new Date();
  const validUntil = new Date(issuedAt);
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  const data: AffiliationRenderData = {
    serial,
    franchiseCode: franchise.code,
    instituteName: franchise.instituteName,
    ownerName: franchise.ownerName,
    address: franchise.address,
    city: franchise.city,
    state: franchise.state,
    issuedAt: issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    verifyUrl,
    qrDataUrl,
    badges,
    headOffice: HEAD_OFFICE,
  };

  const pdfBuf = await renderAffiliationCertPdf(data);
  const key = `affiliation-certs/${year}/${verifyCode}.pdf`;
  await putPublicObject(key, pdfBuf, "application/pdf");

  await db.$transaction(async (tx) => {
    const cert = await tx.certificate.create({
      data: {
        kind: "AFFILIATION",
        serial,
        studentName: franchise.instituteName,
        studentSnapshot: {
          instituteName: franchise.instituteName,
          ownerName: franchise.ownerName,
          address: franchise.address,
          city: franchise.city,
          state: franchise.state,
        },
        courseSnapshot: {
          type: "AFFILIATION",
          validUntil: validUntil.toISOString(),
        },
        franchiseId: franchise.id,
        franchiseCode: franchise.code!,
        badgesSnapshot: badges,
        signerSnapshot: [{ name: "Mr. Ajay Kumar Gupta", title: "Director" }],
        templateVersion: "v1",
        verifyCode,
        pdfKey: key,
      },
    });
    await tx.franchise.update({
      where: { id: franchise.id },
      data: { affiliationCertId: cert.id },
    });
  });
}
