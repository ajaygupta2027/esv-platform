import { z } from "zod";

export const applySchema = z.object({
  instituteName: z.string().trim().min(3).max(120),
  instituteType: z.string().trim().min(2).max(60),
  ownerName: z.string().trim().min(3).max(80),
  ownerEmail: z.string().trim().email(),
  ownerPhone: z.string().regex(/^[6-9]\d{9}$/, "10-digit Indian mobile number bharein"),
  address: z.string().trim().min(10).max(300),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, "6-digit pincode bharein"),
  categories: z.array(z.string()).min(1, "Kam se kam ek course category chunein"),
  message: z.string().trim().max(1000).optional(),
  website: z.string().max(0).optional(), // honeypot - bots yahan phaste hain
});

export const statusSchema = z.object({
  applicationNo: z.string().trim().min(8),
  ownerPhone: z.string().regex(/^[6-9]\d{9}$/),
});
