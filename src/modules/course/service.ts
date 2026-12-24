import { db } from "@/lib/infra/db";

export async function listCourses(includeInactive = true) {
  return db.course.findMany({
    orderBy: [{ category: "asc" }, { title: "asc" }],
    ...(includeInactive ? {} : { where: { active: true } }),
  });
}

export async function getCourse(id: string) {
  return db.course.findUnique({ where: { id } });
}
