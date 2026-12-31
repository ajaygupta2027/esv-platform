"use server";

import { signIn } from "./auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/infra/db";

export type LoginState = {
  error?: string;
  needsTotp?: boolean;
} | null;

export async function loginAction(
  prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get("email") as string | null;
  const password = formData.get("password") as string | null;
  const totpCode = formData.get("totpCode") as string | null;

  if (!email || !password) {
    return { error: "Email aur password dono zaroori hain." };
  }

  try {
    // Pehle user ko fetch karo taaki 2FA check kar sakein
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { totpSecret: true },
    });

    // Agar user ka 2FA enabled hai aur totpCode nahi hai
    if (user?.totpSecret && !totpCode) {
      return {
        needsTotp: true,
        error: "2FA code zaroori hai.",
      };
    }

    // Sign in attempt
    const result = await signIn("credentials", {
      email,
      password,
      totpCode: totpCode || undefined,
      redirect: false,
    });

    if (result?.error) {
      return { error: "Email ya password galat hai." };
    }

    // Successful login - role based redirect
    const updatedUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { role: true },
    });

    if (!updatedUser) {
      return { error: "User nahi mila." };
    }

    const role = updatedUser.role;
    if (role === "SUPER_ADMIN" || role === "ADMIN") {
      redirect("/admin");
    } else if (role === "FRANCHISE") {
      redirect("/partner");
    } else if (role === "STUDENT") {
      redirect("/student");
    } else {
      redirect("/");
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Authentication failed. Please try again." };
    }
    throw error;
  }
}

export async function signOutAction() {
  "use server";
  const { signOut } = await import("./auth");
  await signOut({ redirectTo: "/login" });
}