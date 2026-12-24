import NextAuth from "next-auth";
import type { Role } from "@prisma/client";
import { authConfig } from "@/modules/auth/auth.config";
import { ROLE_PREFIXES, homeFor } from "@/modules/auth/policies";

const { auth } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
});

export default auth((req) => {
  const path = req.nextUrl.pathname;
  const role = req.auth?.user?.role as Role | undefined;

  if (path === "/login") {
    if (role) {
      return Response.redirect(new URL(homeFor(role), req.nextUrl));
    }
    return;
  }

  for (const [required, prefixes] of Object.entries(ROLE_PREFIXES) as [Role, readonly string[]][]) {
    if (!prefixes.some((p) => path.startsWith(p))) continue;

    if (!role) {
      return Response.redirect(
        new URL(`/login?next=${encodeURIComponent(path)}`, req.nextUrl)
      );
    }

    if (role !== required) {
      return Response.redirect(new URL("/403", req.nextUrl));
    }

    return;
  }
});

export const config = {
  matcher: ["/admin/:path*", "/partner/:path*", "/student/:path*", "/login"],
};
