import type { Metadata } from "next";
import { VerifyForm } from "@/components/public/verify-form";

export const metadata: Metadata = { title: "Certificate verification" };

export default function VerifyHome() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">
        Certificate verification
      </h1>
      <p className="mt-3 text-sm leading-6 text-navy-700/80">
        Certificate par chhapa serial number (jaise ESV/2026/0001) ya verify code
        yahan daalein. QR code scan karne par bhi yahi page khulta hai. Verify
        page par certificate ka course, grade, issue date aur issuing centre
        code dikhta hai.
      </p>
      <div className="mt-6">
        <VerifyForm />
      </div>
    </main>
  );
}
