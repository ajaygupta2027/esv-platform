import { db } from "@/lib/infra/db";
import { sendMail } from "@/lib/infra/mail";
import { sendWhatsAppTemplate } from "./adapters/whatsapp";
import { bodyHtml, renderTemplate } from "./render";
import { buildRecipe, type Audience } from "./recipes";
import type { NotificationTemplate } from "@prisma/client";

export async function dispatchEvent(
  type: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const recipe = await buildRecipe(type, payload);
  if (!recipe) return;

  const templates = await db.notificationTemplate.findMany({
    where: { eventKey: type, active: true },
  });

  for (const t of templates) {
    for (const audience of recipe.audiences) {
      await sendForAudience(t, audience, recipe.vars, type);
    }
  }
}

async function sendForAudience(
  t: NotificationTemplate,
  audience: Audience,
  vars: Record<string, string>,
  eventKey: string,
): Promise<void> {
  const subject = t.subject ? renderTemplate(t.subject, vars) : null;
  const body = renderTemplate(t.body, vars);

  try {
    if (t.channel === "EMAIL") {
      if (!audience.email) {
        await log(t.channel, null, eventKey, subject, body, "SKIPPED", "no email recipient");
        return;
      }
      const res = await sendMail(
        audience.email,
        subject ?? "EduSkillVision update",
        bodyHtml(body),
      );
      if (res.skipped) {
        await log(t.channel, audience.email, eventKey, subject, body, "SKIPPED", "mail not configured");
        return;
      }
      await log(
        t.channel,
        audience.email,
        eventKey,
        subject,
        body,
        res.ok ? "SENT" : "FAILED",
        res.ok ? undefined : "mail send failed",
      );
      return;
    }

    if (t.channel === "WHATSAPP") {
      if (!t.providerTemplateId) {
        await log(t.channel, audience.phone ?? null, eventKey, subject, body, "SKIPPED", "whatsapp template not mapped in console");
        return;
      }
      if (!audience.phone) {
        await log(t.channel, null, eventKey, subject, body, "SKIPPED", "no phone recipient");
        return;
      }
      const res = await sendWhatsAppTemplate(audience.phone, t.providerTemplateId, vars);
      await log(t.channel, audience.phone, eventKey, subject, body, res.ok ? "SENT" : "FAILED", res.error);
      return;
    }

    if (t.channel === "INAPP") {
      for (const userId of audience.userIds ?? []) {
        await db.appNotification.create({
          data: {
            userId,
            eventKey,
            title: subject ?? "EduSkillVision update",
            body,
          },
        });
      }
      await log(t.channel, null, eventKey, subject, body, "SENT");
    }
  } catch (e) {
    await log(
      t.channel,
      audience.email ?? audience.phone ?? null,
      eventKey,
      subject,
      body,
      "FAILED",
      e instanceof Error ? e.message : "unknown",
    );
  }
}

async function log(
  channel: string,
  to: string | null,
  eventKey: string,
  subject: string | null,
  body: string,
  status: "SENT" | "FAILED" | "SKIPPED",
  error?: string,
) {
  await db.notificationLog.create({
    data: {
      channel,
      to: to ?? "in-app",
      eventKey,
      status,
      attempts: 1,
      error: error ?? null,
      sentAt: status === "SENT" ? new Date() : null,
      subjectSnapshot: subject,
      bodySnapshot: body,
    },
  });
}