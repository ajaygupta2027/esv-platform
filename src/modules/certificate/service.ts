import { db } from "@/lib/infra/db";

export async function findCertificateByCode(code: string) {
  const clean = code.trim().toUpperCase();
  if (clean.length < 6) return null;

  return db.certificate.findFirst({
    where: {
      OR: [{ verifyCode: clean }, { serial: clean }, { enrollmentNo: clean }],
    },
    select: {
      serial: true,
      enrollmentNo: true,
      studentName: true,
      courseSnapshot: true,
      franchiseCode: true,
      status: true,
      revokedReason: true,
      issuedAt: true,
      pdfKey: true,
      verifyCode: true,
    },
  });
}
