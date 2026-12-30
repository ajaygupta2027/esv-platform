import { redirect } from "next/navigation";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { PartnerShell } from "@/components/partner/partner-shell";

export default async function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const [user, unreadNotifications] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { franchise: { select: { code: true } } },
    }),
    db.appNotification.count({
      where: { userId, readAt: null },
    }),
  ]);

  return (
    <PartnerShell
      name={session.user?.name}
      code={user?.franchise?.code ?? null}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </PartnerShell>
  );
}