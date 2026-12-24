import type { Metadata } from "next";
import { StatusForm } from "@/components/public/status-form";

export const metadata: Metadata = { title: "Application status" };

export default function StatusPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">
        Franchise application status
      </h1>
      <p className="mt-3 text-sm text-navy-700/80">
        Submit ke time mili Application ID aur wahi mobile number daalein jo
        form me diya tha.
      </p>
      <div className="mt-6">
        <StatusForm />
      </div>
    </main>
  );
}
