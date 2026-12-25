import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { verifyOtp } from "@/lib/infra/otp";
import { authConfig } from "./auth.config";
import { loginSchema } from "./schemas";

const isDev = process.env.NODE_ENV !== "production";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        phone: { label: "Phone", type: "tel" },
        otp: { label: "OTP", type: "text" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) {
          if (isDev) {
            console.warn("[auth] loginSchema failed:", parsed.error.flatten());
          }
          return null;
        }
        const data = parsed.data;

        if ("otp" in data) {
          const phone = data.phone.trim();
          const ok = await verifyOtp(phone, data.otp.trim());
          if (!ok.ok) {
            if (isDev) console.warn("[auth] otp invalid:", phone);
            return null;
          }

          const student = await db.student.findFirst({
            where: { phone },
            select: {
              id: true,
              name: true,
              user: { select: { id: true, role: true } },
            },
          });
          if (!student) {
            if (isDev) console.warn("[auth] student not found:", phone);
            return null;
          }
          if (student.user && student.user.role !== "STUDENT") {
            if (isDev) {
              console.warn("[auth] student user role mismatch:", student.user.role);
            }
            return null;
          }

          let userId = student.user?.id;
          if (!userId) {
            const created = await db.user.create({
              data: {
                role: "STUDENT",
                name: student.name,
                phone,
                studentId: student.id,
              },
            });
            userId = created.id;
          }
          await db.user.update({
            where: { id: userId },
            data: { lastLoginAt: new Date() },
          });
          return { id: userId, name: student.name, email: null, role: "STUDENT" };
        }

        const email = data.email.trim().toLowerCase();
        const user = await db.user.findUnique({
          where: { email },
        });
        if (!user) {
          if (isDev) console.warn("[auth] user not found:", email);
          return null;
        }
        if (!user.passwordHash || !user.isActive) {
          if (isDev) {
            console.warn("[auth] inactive or missing hash:", {
              id: user.id,
              role: user.role,
              isActive: user.isActive,
              hasHash: Boolean(user.passwordHash),
            });
          }
          return null;
        }

        const ok = await bcrypt.compare(data.password, user.passwordHash);
        if (!ok) {
          if (isDev) {
            console.warn("[auth] password mismatch:", {
              id: user.id,
              role: user.role,
              email: user.email,
            });
          }
          return null;
        }

        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});
