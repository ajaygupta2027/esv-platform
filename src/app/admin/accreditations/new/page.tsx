// src/app/admin/accreditations/new/page.tsx
import { AccreditationForm } from "@/components/admin/accreditation-form";

export default function NewAccreditationPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Nayi accreditation
      </h1>
      <div className="mt-4">
        <AccreditationForm acc={null} />
      </div>
    </>
  );
}
