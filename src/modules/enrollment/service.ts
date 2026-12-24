import { db } from "@/lib/infra/db";

export async function listStudents(franchiseId: string) {
  return db.student.findMany({
    where: { franchiseId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { enrollments: true } } },
    take: 100,
  });
}

export async function listPendingEnrollments(franchiseId: string) {
  return db.enrollment.findMany({
    where: { franchiseId, certificate: null },
    orderBy: { createdAt: "desc" },
    include: {
      student: { select: { name: true, fatherName: true, phone: true } },
      course: { select: { title: true, slug: true } },
    },
    take: 100,
  });
}

export async function listCertificates(franchiseId: string) {
  return db.certificate.findMany({
    where: { franchiseId, kind: "STUDENT" },
    orderBy: { issuedAt: "desc" },
    select: {
      id: true,
      serial: true,
      enrollmentNo: true,
      studentName: true,
      courseSnapshot: true,
      verifyCode: true,
      pdfKey: true,
      issuedAt: true,
      status: true,
    },
    take: 100,
  });
}
