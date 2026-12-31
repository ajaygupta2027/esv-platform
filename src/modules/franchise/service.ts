import type { FranchiseStatus } from "@prisma/client";
import { db } from "@/lib/infra/db";

const TAKE = 20;

export async function listApplications(status?: FranchiseStatus, page = 1) {
  const where = status ? { status } : {};
  const [items, total] = await Promise.all([
    db.franchise.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * TAKE,
      take: TAKE,
      select: {
        id: true,
        applicationNo: true,
        instituteName: true,
        ownerName: true,
        city: true,
        state: true,
        status: true,
        createdAt: true,
        isTestAccount: true,  // ← YE ADD KARO
      },
    }),
    db.franchise.count({ where }),
  ]);

  return { items, total, page, take: TAKE };
}

export async function getApplicationDetail(id: string) {
  return db.franchise.findUnique({
    where: { id },
    select: {
      id: true,
      applicationNo: true,
      code: true,
      instituteName: true,
      ownerName: true,
      ownerEmail: true,
      ownerPhone: true,
      address: true,
      city: true,
      state: true,
      status: true,
      reviewNote: true,
      docs: true,
      createdAt: true,
      users: { select: { id: true, email: true, role: true } },
    },
  });
}

export async function listFranchises(page = 1) {
  const [items, total] = await Promise.all([
    db.franchise.findMany({
      where: { status: { in: ["APPROVED", "SUSPENDED"] } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * TAKE,
      take: TAKE,
      select: {
        id: true,
        code: true,
        instituteName: true,
        city: true,
        state: true,
        status: true,
        createdAt: true,
      },
    }),
    db.franchise.count({ where: { status: { in: ["APPROVED", "SUSPENDED"] } } }),
  ]);

  return { items, total, page, take: TAKE };
}

export async function getFranchiseDetail(id: string) {
  return db.franchise.findUnique({
    where: { id },
    include: {
      affiliationCert: {
        select: {
          id: true,
          serial: true,
          verifyCode: true,
          pdfKey: true,
          issuedAt: true,
        },
      },
      wallet: {
        include: {
          transactions: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      },
      _count: {
        select: { enrollments: true, certificates: true, students: true },
      },
    },
  });
}
