import { z } from "zod";

export const enrollmentSchema = z.object({
  studentName: z.string().trim().min(3).max(80),
  fatherName: z.string().trim().max(80).optional().or(z.literal("")),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional().or(z.literal("")),
  email: z.string().trim().email().optional().or(z.literal("")),
  courseSlug: z.string().min(2),
  grade: z.string().trim().max(10).optional().or(z.literal("")),
  durationMonths: z.coerce.number().int().min(1).max(36).optional(),
});
