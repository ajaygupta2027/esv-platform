import { redirect } from "next/navigation";
import { auth } from "@/modules/auth/auth";

export default async function AdminPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?next=/admin");
  }

  if (session.user.role !== "SUPER_ADMIN") {
    redirect("/403");
  }

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Admin Dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">
        Logged in as {session.user.name ?? session.user.email} ({session.user.role})
      </p>
    </main>
  );
}
