import { db } from "@/lib/infra/db";

export async function listAccreditations() {
  return db.accreditation.findMany({ orderBy: { order: "asc" } });
}

export async function getAccreditation(id: string) {
  return db.accreditation.findUnique({ where: { id } });
}
