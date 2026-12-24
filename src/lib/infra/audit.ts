import { db } from "./db";
import type { Prisma } from "@prisma/client";

export async function logAudit(
  actorId: string,
  action: string,
  entity: string,
  entityId?: string,
  meta?: Record<string, unknown>
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entity,
      entityId,
      meta: meta ? (meta as Prisma.InputJsonValue) : undefined,
    },
  });
}
