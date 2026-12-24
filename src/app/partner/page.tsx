import { auth } from "@/modules/auth/auth";

export default async function PartnerHome() {
  const session = await auth();
  return (
    <main className="p-8">
      <h1 className="font-display text-2xl font-bold">Partner Console</h1>
      <p className="mt-2 text-sm text-navy-700/80">
        Logged in as {session?.user?.name} ({session?.user?.role}).
      </p>
    </main>
  );
}
