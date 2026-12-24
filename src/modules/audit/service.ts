import { db } from "@/lib/infra/db";

const TAKE = 30;

export async function listAudit(page = 1) {
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * TAKE,
      take: TAKE,
    }),
    db.auditLog.count(),
  ]);

  const actorIds = [...new Set(rows.map((r) => r.actorId))];
  const actors = await db.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(actors.map((a) => [a.id, a.name]));

  return {
    rows: rows.map((r) => ({
      ...r,
      actorName: nameOf.get(r.actorId) ?? r.actorId,
    })),
    total,
    page,
    take: TAKE,
  };
}
