import { db } from "@/lib/infra/db";

export async function TrustBar() {
  const items = await db.accreditation.findMany({
    where: { showOnCert: true },
    orderBy: { order: "asc" },
    select: { name: true },
  });

  if (items.length === 0) return null;

  return (
    <div className="border-y border-navy-900/10 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-3">
        {items.map((i) => (
          <span
            key={i.name}
            className="text-xs font-semibold uppercase tracking-wider text-navy-700/70"
          >
            {i.name}
          </span>
        ))}
      </div>
    </div>
  );
}
