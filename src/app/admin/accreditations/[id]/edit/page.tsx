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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Edit Accreditation: {acc.name}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Update badge logo, validity dates, or certificate visibility.
        </p>
      </div>
      <AccreditationForm
        acc={acc}
        error={sp.error}
        logoUrl={publicUrl(acc.logoKey)}
      />
    </div>
  );
}
