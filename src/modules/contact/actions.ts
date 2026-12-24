// src/modules/contact/actions.ts
"use server";

import { contactSchema } from "./schemas";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";
import { sendMail } from "@/lib/infra/mail";
import { emit } from "@/modules/notification/service";

export type ContactState = { ok: boolean; message: string } | null;

export async function contactAction(
  _prev: ContactState,
  formData: FormData
): Promise<ContactState> {
  const ip = await clientIp();
  if (!(await rateLimit(`rl:contact:${ip}`, 3, 300))) {
    return {
      ok: false,
      message: "Bahut saari requests. 5 minute baad try karein.",
    };
  }

  const parsed = contactSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Form check karein.",
    };
  }

  if (parsed.data.company) {
    return { ok: false, message: "Submission reject hui." };
  }

  await emit("contact.message", {
    name: parsed.data.name,
    email: parsed.data.email,
  });

  await sendMail(
    "info@eduskillvision.com",
    `Website enquiry: ${parsed.data.name}`,
    `<p>${parsed.data.name} (${parsed.data.email}${
      parsed.data.phone ? `, ${parsed.data.phone}` : ""
    })</p><p>${parsed.data.message}</p>`
  );

  return {
    ok: true,
    message: "Message mil gaya hai. 1 working din me reply karte hain.",
  };
}
