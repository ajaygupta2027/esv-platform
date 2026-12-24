import type { Prisma } from "@prisma/client";
import { db } from "./infra/db";

/** Atomic counter: UPSERT ... RETURNING — concurrent requests me duplicate nahi. */
export async function nextSerial(
  key: string,
  tx: Prisma.TransactionClient = db
): Promise<number> {
  const rows = await tx.$queryRaw<{ value: number }[]>`
    INSERT INTO sequences (key, value) VALUES (${key}, 1)
    ON CONFLICT (key) DO UPDATE SET value = sequences.value + 1
    RETURNING value
  `;
  return rows[0].value;
}

export function formatSerial(
  prefix: string,
  year: number,
  n: number,
  width = 4
): string {
  return `${prefix}/${year}/${String(n).padStart(width, "0")}`;
}
