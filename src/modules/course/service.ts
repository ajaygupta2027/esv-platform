import { db } from "@/lib/infra/db";

export async function listCourses(includeInactive = true) {
  return db.course.findMany({
    include: { category: true, subCategory: true },
    orderBy: [{ title: "asc" }],
    ...(includeInactive ? {} : { where: { active: true } }),
  });
}

export async function getCourse(id: string) {
  return db.course.findUnique({
    where: { id },
    include: { category: true, subCategory: true },
  });
}