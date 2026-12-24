import type { Role } from "@prisma/client";

export const ROLE_PREFIXES: Record<Role, readonly string[]> = {
  SUPER_ADMIN: ["/admin"],
  ADMIN: ["/admin"],
  FRANCHISE: ["/partner"],
  STUDENT: ["/student"],
};

export function homeFor(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMIN":
      return "/admin";
    case "FRANCHISE":
      return "/partner";
    case "STUDENT":
      return "/student";
  }
}
