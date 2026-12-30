import { env } from "@/lib/env";

/**
 * Fast2SMS WhatsApp Business API (Meta-approved templates, no DLT).
 * Keep provider-specific payload isolated here (ADR-001).
 */
export async function sendWhatsAppTemplate(
  phone: string,
  providerTemplateId: string,
  vars: Record<string, string>,
): Promise<{ ok: boolean; error?: string }> {
  if (!env.FAST2SMS_API_KEY) {
    if (env.NODE_ENV !== "production") {
      console.log(`[wa-dev] ${phone} template=${providerTemplateId}`, vars);
      return { ok: true };
    }
    return { ok: false, error: "FAST2SMS_API_KEY not set" };
  }

  const res = await fetch("https://api.fast2sms.com/v2/whatsapp", {
    method: "POST",
    headers: {
      "api-key": env.FAST2SMS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      template_id: providerTemplateId,
      recipient_number: phone,
      template_params: Object.values(vars),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[whatsapp] API error:", res.status, text);
    return { ok: false, error: `WhatsApp API ${res.status}` };
  }

  const json = (await res.json()) as { success?: boolean; message?: string };
  if (json.success === false) {
    return { ok: false, error: json.message ?? "WhatsApp delivery fail" };
  }
  return { ok: true };
}