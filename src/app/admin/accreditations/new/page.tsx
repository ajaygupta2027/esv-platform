// src/app/admin/accreditations/new/page.tsx
import { AccreditationForm } from "@/components/admin/accreditation-form";

export default function NewAccreditationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          New Accreditation
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add a compliance credential or trust badge.
        </p>
      </div>
      <AccreditationForm acc={null} />
    </div>
  );
}
