import { auth } from "@/modules/auth/auth";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  return (
    <AdminShell
      userName={session?.user?.name}
      userEmail={session?.user?.email}
      userRole={session?.user?.role}
    >
      {children}
    </AdminShell>
  );
}
