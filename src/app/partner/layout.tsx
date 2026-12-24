import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { PartnerShell } from "@/components/partner/partner-shell";

export default async function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: { franchise: { select: { code: true } } },
      })
    : null;

  return (
    <PartnerShell name={session?.user?.name} code={user?.franchise?.code}>
      {children}
    </PartnerShell>
  );
}
