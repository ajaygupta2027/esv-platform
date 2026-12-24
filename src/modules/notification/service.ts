import { db } from "@/lib/infra/db";
import type { Prisma } from "@prisma/client";

export async function emit(
  type: string,
  payload: Record<string, unknown>
): Promise<void> {
  await db.outboxEvent.create({
    data: {
      type,
      payload: payload as Prisma.InputJsonValue,
    },
  });
}
