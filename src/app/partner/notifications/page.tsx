import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { markAllReadAction } from "@/modules/notification/actions";

export default async function PartnerNotifications() {
  const session = await auth();
  const items = await db.appNotification.findMany({
    where: { userId: session?.user?.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900">Notifications</h1>
        {items.some((i) => !i.readAt) && (
          <form action={markAllReadAction}>
            <button className="rounded-md border border-navy-900/20 px-3 py-1.5 text-xs">Sab read karein</button>
          </form>
        )}
      </div>
      <div className="mt-4 space-y-2">
        {items.map((n) => (
          <div key={n.id} className={`rounded-xl border p-4 ${n.readAt ? "border-navy-900/10 bg-white" : "border-gold-500/50 bg-gold-500/5"}`}>
            <p className="text-sm font-semibold text-navy-900">{n.title}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-navy-700/80">{n.body}</p>
            <p className="mt-1 text-xs text-navy-700/50">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
          </div>
        ))}
        {items.length === 0 && <p className="rounded-xl bg-white p-6 text-sm text-navy-700/60">Koi notification nahi.</p>}
      </div>
    </>
  );
}