import type { Role } from "@prisma/client";
import { auth } from "./auth";

export class UnauthorizedError extends Error {
  constructor() {
    super("Session expired hai ya is action ka access nahi hai.");
  }
}

export async function requireRoles(...roles: Role[]) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user?.id || !role || !roles.includes(role)) {
    throw new UnauthorizedError();
  }
  return { userId: session.user.id, role };
}
