import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/infra/db";
import { verifyOtp } from "@/lib/infra/otp";
import { authConfig } from "./auth.config";
import { loginSchema } from "./schemas";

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
        if (!parsed.success) return null;
        const data = parsed.data;

        if ("otp" in data) {
          const ok = await verifyOtp(data.phone, data.otp);
          if (!ok.ok) return null;

          const student = await db.student.findFirst({
            where: { phone: data.phone },
            select: {
              id: true,
              name: true,
              user: { select: { id: true, role: true } },
            },
          });
          if (!student) return null;
          if (student.user && student.user.role !== "STUDENT") return null;

          let userId = student.user?.id;
          if (!userId) {
            const created = await db.user.create({
              data: {
                role: "STUDENT",
                name: student.name,
                phone: data.phone,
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

        const user = await db.user.findUnique({
          where: { email: data.email.toLowerCase() },
        });
        if (!user?.passwordHash || !user.isActive) return null;
        const ok = await bcrypt.compare(data.password, user.passwordHash);
        if (!ok) return null;

        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});
