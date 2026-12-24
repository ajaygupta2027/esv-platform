// src/app/admin/accreditations/[id]/edit/page.tsx
import { notFound } from "next/navigation";
import { getAccreditation } from "@/modules/accreditation/service";
import { publicUrl } from "@/lib/infra/storage";
import { AccreditationForm } from "@/components/admin/accreditation-form";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function EditAccreditationPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const acc = await getAccreditation(id);
  if (!acc) notFound();

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Accreditation edit: {acc.name}
      </h1>
      <div className="mt-4">
        <AccreditationForm
          acc={acc}
          error={sp.error}
          logoUrl={publicUrl(acc.logoKey)}
        />
      </div>
    </>
  );
}
