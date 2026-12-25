import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import { publicUrl } from "@/lib/infra/storage";

type Props = {
  instituteName: string;
  code?: string | null;
  serial?: string | null;
  verifyCode?: string | null;
  pdfKey?: string | null;
  issuedAt?: Date | string | null;
};

export function AffiliationCertCard({
  instituteName,
  code,
  serial,
  verifyCode,
  pdfKey,
  issuedAt,
}: Props) {
  const url = pdfKey ? publicUrl(pdfKey) : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Affiliation Certificate
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {instituteName}
              {code ? ` · Centre ${code}` : ""}
              {serial ? ` · Serial ${serial}` : ""}
              {issuedAt
                ? ` · Issued ${new Date(issuedAt).toLocaleDateString("en-IN")}`
                : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {verifyCode && (
            <Link
              href={`/verify/${verifyCode}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:text-slate-200"
            >
              Verify <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-105"
            >
              Download PDF <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {pdfKey ? "Public URL pending" : "Generating / not synced"}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
