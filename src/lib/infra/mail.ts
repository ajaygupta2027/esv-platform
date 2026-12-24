import { Resend } from "resend";
import { env } from "@/lib/env";

export async function sendMail(to: string, subject: string, html: string) {
  if (!env.RESEND_API_KEY) {
    console.warn("[mail] RESEND_API_KEY not set — skipped:", subject);
    return { skipped: true as const };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("[mail] send failed:", error.message);
    return { skipped: false as const, ok: false as const };
  }

  return { skipped: false as const, ok: true as const };
}
