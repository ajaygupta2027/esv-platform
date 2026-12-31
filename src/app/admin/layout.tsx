import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  const unreadNotifications = userId
    ? await db.appNotification.count({
      where: { userId, readAt: null },
    })
    : 0;

  const pendingRequests = await db.franchiseCategoryRequest.count({
    where: { status: "PENDING" },
  });
  return (
    <AdminShell
    userName={session?.user?.name}
    userEmail={session?.user?.email}
    userRole={session?.user?.role}
    unreadNotifications={unreadNotifications}
    pendingCategoryRequests={pendingRequests}
  >
    {children}
  </AdminShell>
  );
}