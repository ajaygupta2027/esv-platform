// src/app/partner/students/import/page.tsx
import { CsvImportForm } from "@/components/partner/csv-import-form";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function ImportPage({ searchParams }: Props) {
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          CSV Bulk Import
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Upload a CSV batch to create students and course enrollments at once.
        </p>
      </div>
      <CsvImportForm error={sp.error} />
    </div>
  );
}
