"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/infra/db";
import { sendMail } from "@/lib/infra/mail";
import { requireRoles } from "@/modules/auth/guard";
import { homeFor } from "@/modules/auth/policies";
import { sendWhatsAppTemplate } from "./adapters/whatsapp";
import { bodyHtml } from "./render";

export async function markAllReadAction() {
  const { userId, role } = await requireRoles(
    "SUPER_ADMIN",
    "ADMIN",
    "FRANCHISE",
    "STUDENT",
  );
  await db.appNotification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/partner/notifications");
  revalidatePath("/student/notifications");
  redirect(`${homeFor(role)}/notifications`);
}

export async function resendLogAction(formData: FormData) {
  await requireRoles("SUPER_ADMIN", "ADMIN");
  const id = String(formData.get("id") ?? "");
  const row = await db.notificationLog.findUnique({ where: { id } });
  if (!row) redirect("/admin/notifications?error=log+not+found");

  let error: string | null = null;
  let nextStatus: "SENT" | "FAILED" | "SKIPPED" = "SENT";

  try {
    if (row.channel === "EMAIL") {
      const res = await sendMail(
        row.to,
        row.subjectSnapshot ?? "EduSkillVision",
        bodyHtml(row.bodySnapshot ?? ""),
      );
      if (res.skipped) {
        nextStatus = "SKIPPED";
        error = "mail not configured";
      } else if (!res.ok) {
        nextStatus = "FAILED";
        error = "mail send failed";
      }
    } else if (row.channel === "WHATSAPP") {
      const t = await db.notificationTemplate.findFirst({
        where: { eventKey: row.eventKey, channel: "WHATSAPP" },
      });
      if (!t?.providerTemplateId) {
        nextStatus = "SKIPPED";
        error = "template not mapped";
      } else {
        const res = await sendWhatsAppTemplate(row.to, t.providerTemplateId, {});
        if (!res.ok) {
          nextStatus = "FAILED";
          error = res.error ?? "whatsapp failed";
        }
      }
    }
  } catch (e) {
    nextStatus = "FAILED";
    error = e instanceof Error ? e.message : "failed";
  }

  await db.notificationLog.update({
    where: { id },
    data: {
      status: nextStatus,
      attempts: { increment: 1 },
      error,
      sentAt: nextStatus === "SENT" ? new Date() : null,
    },
  });

  revalidatePath("/admin/notifications");
  redirect(
    `/admin/notifications?ok=${nextStatus === "SENT" ? "resent" : "resend-failed"}`,
  );
}

export async function saveTemplateAction(formData: FormData) {
  await requireRoles("SUPER_ADMIN", "ADMIN");
  const id = String(formData.get("id") ?? "");
  await db.notificationTemplate.update({
    where: { id },
    data: {
      subject: String(formData.get("subject") || "") || null,
      body: String(formData.get("body") ?? ""),
      providerTemplateId:
        String(formData.get("providerTemplateId") || "") || null,
      active: formData.get("active") === "on",
    },
  });

  revalidatePath("/admin/notifications");
  redirect("/admin/notifications?ok=template-saved");
}