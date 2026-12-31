import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";

export const HQ_EMAIL = "info@eduskillvision.com";

export interface Audience {
  email?: string | null;
  phone?: string | null;
  userIds?: string[];
}

export interface Recipe {
  audiences: Audience[];
  vars: Record<string, string>;
}

const rupees = (paise: unknown) =>
  ((Number(paise) || 0) / 100).toLocaleString("en-IN");

async function franchiseUserIds(franchiseId: string): Promise<string[]> {
  const users = await db.user.findMany({
    where: { franchiseId },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

export async function buildRecipe(
  type: string,
  p: Record<string, unknown>,
): Promise<Recipe | null> {
  switch (type) {
    case "franchise.application_submitted":
      return {
        audiences: [{ email: HQ_EMAIL }],
        vars: {
          applicationNo: String(p.applicationNo ?? ""),
          instituteName: String(p.instituteName ?? ""),
          ownerName: String(p.ownerName ?? ""),
          ownerPhone: String(p.ownerPhone ?? ""),
        },
      };

    case "franchise.approved":
    case "franchise.rejected":
    case "franchise.changes_requested":
    case "franchise.suspended":
    case "franchise.reactivated": {
      const fr = await db.franchise.findUnique({
        where: { id: String(p.franchiseId ?? "") },
        select: {
          id: true,
          code: true,
          instituteName: true,
          ownerEmail: true,
          ownerPhone: true,
          reviewNote: true,
        },
      });
      if (!fr) return null;
      return {
        audiences: [
          {
            email: fr.ownerEmail,
            phone: fr.ownerPhone,
            userIds: await franchiseUserIds(fr.id),
          },
        ],
        vars: {
          instituteName: fr.instituteName,
          code: fr.code ?? "",
          reason: fr.reviewNote ?? "",
          loginUrl: `${env.APP_URL}/login`,
        },
      };
    }

    case "wallet.recharged": {
      const franchiseId = String(p.franchiseId ?? "");
      return {
        audiences: [
          {
            email: (p.ownerEmail as string) ?? null,
            phone: (p.ownerPhone as string) ?? null,
            userIds: franchiseId ? await franchiseUserIds(franchiseId) : [],
          },
        ],
        vars: {
          instituteName: String(p.instituteName ?? ""),
          amount: rupees(p.amountPaise),
          balance: rupees(p.balancePaise),
          rzpPaymentId: String(p.rzpPaymentId ?? ""),
          method: String(p.method ?? "online (Razorpay)"),
        },
      };
    }

    case "certificate.issued": {
      const cert = await db.certificate.findUnique({
        where: { id: String(p.certificateId ?? "") },
        select: {
          studentName: true,
          courseSnapshot: true,
          serial: true,
          verifyCode: true,
          franchiseId: true,
        },
      });
      if (!cert) return null;
      const course = cert.courseSnapshot as { title?: string };
      return {
        audiences: [
          {
            email: (p.studentEmail as string) ?? null,
            phone: (p.studentPhone as string) ?? null,
          },
          { userIds: await franchiseUserIds(cert.franchiseId) },
        ],
        vars: {
          studentName: cert.studentName,
          courseTitle: course?.title ?? "",
          serial: cert.serial,
          verifyUrl: `${env.APP_URL}/verify/${cert.verifyCode}`,
        },
      };
    }

    case "price.updated": {
      const franchises = await db.franchise.findMany({
        where: { status: { in: ["APPROVED", "SUSPENDED"] } },
        select: { id: true, ownerEmail: true, ownerPhone: true },
      });
      const audiences: Audience[] = [];
      const userIds: string[] = [];
      for (const f of franchises) {
        audiences.push({ email: f.ownerEmail, phone: f.ownerPhone });
        userIds.push(...(await franchiseUserIds(f.id)));
      }
      if (userIds.length > 0) audiences.push({ userIds });
      return {
        audiences,
        vars: {
          oldPrice: rupees(p.oldPaise),
          newPrice: rupees(p.newPaise),
          effectiveDate: new Date(String(p.effectiveFrom)).toLocaleDateString(
            "en-IN",
            { day: "2-digit", month: "short", year: "numeric" },
          ),
          note: String(p.note ?? ""),
        },
      };
    }

    case "contact.message":
      return {
        audiences: [{ email: HQ_EMAIL }],
        vars: {
          name: String(p.name ?? ""),
          email: String(p.email ?? ""),
          message: String(p.message ?? ""),
        },
      };

    case "course.price.updated": {
      const franchises = await db.franchise.findMany({
        where: { status: { in: ["APPROVED", "SUSPENDED"] } },
        select: { id: true, ownerEmail: true, ownerPhone: true, instituteName: true, code: true },
      });
      const audiences: Audience[] = [];
      const userIds: string[] = [];
      for (const f of franchises) {
        audiences.push({ email: f.ownerEmail, phone: f.ownerPhone });
        userIds.push(...(await franchiseUserIds(f.id)));
      }
      if (userIds.length > 0) audiences.push({ userIds });

      const courses = (p.updatedCourses as Array<{ title: string; oldPrice: number; newPrice: number }>) ?? [];
      const courseList = courses.map((c) => `• ${c.title}: ₹${c.oldPrice} → ₹${c.newPrice}`).join("\n");

      return {
        audiences,
        vars: {
          categoryName: String(p.categoryName ?? ""),
          courseList,
          note: String(p.note ?? ""),
          changedBy: String(p.changedBy ?? ""),
        },
      };
    }
    default:
      return null;
  }
}