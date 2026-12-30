"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/infra/db";
import { signIn, signOut } from "./auth";
import { loginSchema } from "./schemas";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";

export type AuthFormState = { error?: string } | null;

function resolveDashboardPath(role: string | null | undefined): string {
  switch (role) {
    case "PARTNER":
    case "FRANCHISE":
    case "FRANCHISE_ADMIN":
      return "/partner";
    case "STUDENT":
      return "/student";
    default:
      return "/admin";
  }
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const raw = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };

  const ip = await clientIp();
  if (!(await rateLimit(`rl:login:${ip}`, 5, 600))) {
    return { error: "Bahut saari koshish — 10 minute baad try karein." };
  }

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success || !("email" in parsed.data)) {
    return { error: "Enter a valid email address and password." };
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw e;
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { role: true },
  });

  redirect(resolveDashboardPath(user?.role));
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export type LoginState = AuthFormState;
