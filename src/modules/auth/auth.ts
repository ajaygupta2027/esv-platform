import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import * as OTPAuth from "otpauth";
import { db } from "@/lib/infra/db";
import { verifyOtp } from "@/lib/infra/otp";
import type { Role } from "@prisma/client";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { type: "email" },
        password: { type: "password" },
        phone: { type: "tel" },
        otp: { type: "text" },
        totpCode: { type: "text" },  // ✅ ADDED: TOTP code field
      },
      async authorize(credentials) {
        if (!credentials) return null;

        const email = credentials.email as string | undefined;
        const password = credentials.password as string | undefined;
        const phone = credentials.phone as string | undefined;
        const otp = credentials.otp as string | undefined;
        const totpCode = credentials.totpCode as string | undefined;  // ✅ EXTRACT TOTP CODE

        // Email + Password login
        if (email && password) {
          const user = await db.user.findUnique({
            where: { email: email.toLowerCase() },
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              passwordHash: true,
              totpSecret: true,
              isActive: true,
              franchiseId: true,
              studentId: true,
            },
          });

          if (!user || !user.passwordHash || !user.isActive) {
            console.log("[AUTH] User not found or inactive:", email);
            return null;
          }

          const isValid = await bcrypt.compare(password, user.passwordHash);
          if (!isValid) {
            console.log("[AUTH] Password mismatch:", email);
            return null;
          }

          // 2FA validation section 
          if (user.totpSecret) {
            if (!totpCode) {
              console.log("[AUTH] 2FA required but code not provided:", email);
              throw new Error("Two-factor authentication required");
            }

            // Validate TOTP code length
            if (totpCode.length !== 6 || !/^\d{6}$/.test(totpCode)) {
              console.log("[AUTH] Invalid TOTP format:", email, "Code:", totpCode);
              return null;
            }

            const totp = new OTPAuth.TOTP({
              issuer: "EduSkillVision",
              label: user.email || "user",
              algorithm: "SHA1",
              digits: 6,
              period: 30,
              secret: OTPAuth.Secret.fromBase32(user.totpSecret),
            });

            // ✅ STRICT MODE: window: 0 = sirf current 30-second period ka code
            const delta = totp.validate({ token: totpCode, window: 0 });

            if (delta === null) {
              console.log("[AUTH] Invalid or expired TOTP code:", email, "Code:", totpCode);
              return null;  // ❌ Galat ya expired code → login fail
            }

            console.log("[AUTH] TOTP validated successfully:", email, "Delta:", delta);
          }

          // Update last login
          await db.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            franchiseId: user.franchiseId,
            studentId: user.studentId,
          };
        }

        // Phone + OTP login (Student)
        if (phone && otp) {
          const otpResult = await verifyOtp(phone, otp);
          if (!otpResult.ok) {
            console.log("[AUTH] Student OTP invalid:", phone);
            return null;
          }

          const student = await db.student.findFirst({
            where: { phone },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  role: true,
                },
              },
            },
          });

          if (!student || !student.user) {
            console.log("[AUTH] Student not found:", phone);
            return null;
          }

          return {
            id: student.user.id,
            name: student.user.name,
            role: student.user.role,
            studentId: student.id,
          };
        }

        return null;
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.franchiseId = (user as any).franchiseId;
        token.studentId = (user as any).studentId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
  },
});