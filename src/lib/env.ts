import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(10, "DATABASE_URL missing"),
  REDIS_URL: z.string().default("redis://localhost:6380"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET missing (npx auth secret)"),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().default("esv-assets"),
  R2_PUBLIC_URL: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("EduSkillVision <no-reply@eduskillvision.com>"),
  FAST2SMS_API_KEY: z.string().optional(),
  WORKER_CONCURRENCY: z.coerce.number().optional(),
  R2_BUCKET_PUBLIC: z.string().min(1).default("esv-public"),
});

export const env = schema.parse(process.env);
