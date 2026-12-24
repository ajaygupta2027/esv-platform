import type { Metadata } from "next";
import Link from "next/link";
import { findCertificateByCode } from "@/modules/certificate/service";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Verify certificate",
  robots: "noindex",
};

type Props = { params: Promise<{ code: string }> };

export default async function VerifyPage({ params }: Props) {
  const { code } = await params;
  const ip = await clientIp();
  const allowed = await rateLimit(`rl:verify:${ip}`, 20, 60);
  if (!allowed) {
    return (
      <Shell
        tone="warn"
        title="Thodi der rukhein"
        body="Bahut saare verification requests aa rahe hain. 1 minute baad try karein."
      />
    );
  }

  const cert = await findCertificateByCode(decodeURIComponent(code));
  if (!cert) {
    return (
      <Shell
        tone="warn"
        title="Certificate nahi mila"
        body={`Code "${code}" hamare records me nahi hai. Number dobara check karein - ya certificate jis centre ne diya hai unse confirm karein. Madad ke liye +91 84630 65317 par call karein.`}
      />
    );
  }

  if (cert.status === "REVOKED") {
    return (
      <Shell
        tone="bad"
        title="Certificate revoked"
        body={`Ye certificate ab valid nahi hai.${
          cert.revokedReason ? ` Reason: ${cert.revokedReason}` : ""
        } Koi bhi sanstha is certificate ko accept na kare.`}
      />
    );
  }

  const course = cert.courseSnapshot as {
    title?: string;
    durationMonths?: number;
    grade?: string;
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <div className="rounded-xl border-2 border-green-600/40 bg-white p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-green-700">
          Valid certificate
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-navy-900">
          {cert.studentName}
        </h1>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-navy-700/60">Course</dt>
            <dd className="font-semibold text-navy-900">
              {course.title ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Grade</dt>
            <dd className="font-semibold text-navy-900">
              {course.grade ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Duration</dt>
            <dd className="font-semibold text-navy-900">
              {course.durationMonths ?? "-"} months
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Issued on</dt>
            <dd className="font-semibold text-navy-900">
              {new Date(cert.issuedAt).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Serial no.</dt>
            <dd className="font-mono text-navy-900">{cert.serial}</dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Centre code</dt>
            <dd className="font-mono text-navy-900">{cert.franchiseCode}</dd>
          </div>
        </dl>
        {cert.pdfKey && env.R2_PUBLIC_URL && (
          <a
            href={`${env.R2_PUBLIC_URL}/${cert.pdfKey}`}
            target="_blank"
            rel="noopener"
            className="mt-6 inline-block rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700"
          >
            Certificate PDF dekhein
          </a>
        )}
        <p className="mt-6 text-xs text-navy-700/60">
          Ye record EduSkillVision ke system me immutably stored hai — issue
          hone ke baad isme badlav nahi kiya ja sakta.
        </p>
      </div>
      <Link
        href="/verify"
        className="mt-4 inline-block text-sm text-navy-700 underline"
      >
        Doosra certificate verify karein
      </Link>
    </main>
  );
}

function Shell({
  tone,
  title,
  body,
}: {
  tone: "warn" | "bad";
  title: string;
  body: string;
}) {
  const ring = tone === "bad" ? "border-red-600/40" : "border-gold-500/50";
  const chip = tone === "bad" ? "text-red-700" : "text-gold-600";
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <div className={`rounded-xl border-2 ${ring} bg-white p-8`}>
        <p className={`text-xs font-bold uppercase tracking-widest ${chip}`}>
          {tone === "bad" ? "Not valid" : "!"}
        </p>
        <h1 className="mt-3 font-display text-2xl font-bold text-navy-900">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-navy-700/80">{body}</p>
      </div>
    </main>
  );
}
