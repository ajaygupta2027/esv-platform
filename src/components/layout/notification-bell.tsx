import Link from "next/link";
import { db } from "@/lib/infra/db";

export async function NotificationBell({
  userId,
  href,
}: {
  userId: string;
  href: string;
}) {
  const unread = await db.appNotification.count({
    where: { userId, readAt: null },
  });

  return (
    <Link
      href={href}
      className="relative rounded-md border border-white/25 px-2.5 py-1 text-xs hover:bg-white/10"
    >
      Bell
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-navy-950">
          {unread}
        </span>
      )}
    </Link>
  );
}