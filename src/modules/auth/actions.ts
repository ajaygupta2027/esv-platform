"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "./auth";
import { loginSchema } from "./schemas";
import { homeFor } from "./policies";
import { db } from "@/lib/infra/db";

export type LoginState = { error?: string } | null;

export async function loginAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const emailRaw = formData.get("email");
  const passwordRaw = formData.get("password");

  const parsed = loginSchema.safeParse({
    email: typeof emailRaw === "string" ? emailRaw.trim() : "",
    password: typeof passwordRaw === "string" ? passwordRaw : "",
  });

  if (!parsed.success) {
    return { error: "Email aur password dono sahi bharein." };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Email ya password galat hai." };
    }
    throw e;
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { role: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return { error: "Session create nahi hua, dobara try karein." };
  }

  redirect(homeFor(user.role));
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}