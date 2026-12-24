import type { Prisma } from "@prisma/client";
import { db } from "@/lib/infra/db";
import { enqueueOutbox } from "@/lib/infra/queue";

export async function emit(
  type: string,
  payload: Record<string, unknown>
): Promise<void> {
  const row = await db.outboxEvent.create({
    data: { type, payload: payload as Prisma.InputJsonValue },
  });
  await enqueueOutbox(row.id);
}
