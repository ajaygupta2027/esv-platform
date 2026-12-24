"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "./auth";
import { loginSchema } from "./schemas";

export type AuthFormState = { error?: string } | null;

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const raw = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };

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
      redirectTo: "/admin",
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw e;
  }

  return null;
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export type LoginState = AuthFormState;
