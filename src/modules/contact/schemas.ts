// src/modules/contact/schemas.ts
import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(3).max(80),
  email: z.string().trim().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional().or(z.literal("")),
  message: z.string().trim().min(10).max(1000),
  company: z.string().max(0).optional(), // honeypot
});
