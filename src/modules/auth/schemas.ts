import { z } from "zod";

export const loginSchema = z.union([
  z.object({ email: z.string().trim().email(), password: z.string().min(8) }),
  z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/),
    otp: z.string().regex(/^\d{6}$/, "Enter a 6-digit OTP."),
  }),
]);

export type LoginInput = z.infer<typeof loginSchema>;