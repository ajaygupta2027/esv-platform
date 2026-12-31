import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  totpCode: z.string().regex(/^\d{6}$/, "6-digit code required").optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;