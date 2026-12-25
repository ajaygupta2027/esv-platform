import { db } from "@/lib/infra/db";

export async function findCertificateByCode(code: string) {
  const clean = code.trim().toUpperCase();
  if (clean.length < 6) return null;

  return db.certificate.findFirst({
    where: {
      OR: [{ verifyCode: clean }, { serial: clean }, { enrollmentNo: clean }],
    },
    select: {
      id: true,
      kind: true,
      serial: true,
      enrollmentNo: true,
      studentName: true,
      studentSnapshot: true,
      courseSnapshot: true,
      franchiseId: true,
      franchiseCode: true,
      status: true,
      revokedReason: true,
      issuedAt: true,
      pdfKey: true,
      verifyCode: true,
      franchise: {
        select: {
          code: true,
          instituteName: true,
          ownerName: true,
          address: true,
          city: true,
          state: true,
          status: true,
        },
      },
    },
  });
}
