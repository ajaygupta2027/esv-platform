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

type StudentSnapshot = {
  instituteName?: string;
  ownerName?: string;
  owner?: string;
  director?: string;
  address?: string;
  street?: string;
  city?: string;
  state?: string;
  pincode?: string;
};

type CourseSnapshot = {
  type?: string;
  title?: string;
  durationMonths?: number;
  grade?: string;
  validUntil?: string;
};

type FranchiseRel = {
  code?: string | null;
  instituteName?: string | null;
  ownerName?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  status?: string | null;
};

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

  const studentSnap = (cert.studentSnapshot ?? {}) as StudentSnapshot;
  const courseSnap = (cert.courseSnapshot ?? {}) as CourseSnapshot;
  const franchiseRel = (
    cert as typeof cert & { franchise?: FranchiseRel | null }
  ).franchise;

  const isAffiliation =
    cert.kind === "AFFILIATION" || courseSnap.type === "AFFILIATION";

  const pdfHref =
    cert.pdfKey && env.R2_PUBLIC_URL
      ? `${env.R2_PUBLIC_URL.replace(/\/+$/, "")}/${cert.pdfKey.replace(/^\/+/, "")}`
      : null;

  if (isAffiliation) {
    const instituteName =
      studentSnap.instituteName ?? franchiseRel?.instituteName ?? cert.studentName;

    const ownerName =
      studentSnap.ownerName ??
      studentSnap.owner ??
      studentSnap.director ??
      franchiseRel?.ownerName ??
      "-";

    const centreAddress =
      [
        studentSnap.address ?? studentSnap.street ?? franchiseRel?.address,
        studentSnap.city ?? franchiseRel?.city,
        studentSnap.state ?? franchiseRel?.state,
        studentSnap.pincode,
      ]
        .filter((v): v is string => Boolean(v && v.trim()))
        .join(", ") || "-";

    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-xl border-2 border-amber-500/50 bg-white p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Authorized centre affiliation
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-navy-900">
            {instituteName}
          </h1>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-navy-700/60">Centre code</dt>
              <dd className="font-mono font-semibold text-navy-900">
                {cert.franchiseCode}
              </dd>
            </div>
            <div>
              <dt className="text-navy-700/60">Affiliation serial</dt>
              <dd className="font-mono font-semibold text-navy-900">
                {cert.serial}
              </dd>
            </div>
            <div>
              <dt className="text-navy-700/60">Owner / Director</dt>
              <dd className="font-semibold text-navy-900">{ownerName}</dd>
            </div>
            <div>
              <dt className="text-navy-700/60">Valid until</dt>
              <dd className="font-semibold text-navy-900">
                {courseSnap.validUntil
                  ? new Date(courseSnap.validUntil).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "-"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-navy-700/60">Centre address</dt>
              <dd className="font-medium text-navy-900">{centreAddress}</dd>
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
          </dl>
          {pdfHref && (
            <a
              href={pdfHref}
              target="_blank"
              rel="noopener"
              className="mt-6 inline-block rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700"
            >
              Affiliation certificate PDF dekhein
            </a>
          )}
          <p className="mt-6 text-xs text-navy-700/60">
            Ye affiliation record EduSkillVision ke system me verified hai.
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
              {courseSnap.title ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Grade</dt>
            <dd className="font-semibold text-navy-900">
              {courseSnap.grade ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-navy-700/60">Duration</dt>
            <dd className="font-semibold text-navy-900">
              {courseSnap.durationMonths ?? "-"} months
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
        {pdfHref && (
          <a
            href={pdfHref}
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
