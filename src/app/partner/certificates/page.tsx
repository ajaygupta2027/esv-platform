import Link from "next/link";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";
import {
  listPendingEnrollments,
  listCertificates,
} from "@/modules/enrollment/service";
import { Banner, StatusBadge } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { issueCertificateAction } from "@/modules/certificate/actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PartnerCertificates({ searchParams }: Props) {
  const sp = await searchParams;
  const session = await auth();
  const me = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: { franchiseId: true },
      })
    : null;

  const [pending, issued] = me?.franchiseId
    ? await Promise.all([
        listPendingEnrollments(me.franchiseId),
        listCertificates(me.franchiseId),
      ])
    : [[], []];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Credential Issuance
        </p>
        <h1 className="mt-1 text-2xl font-bold">Certificates</h1>
        <p className="mt-1 text-sm text-slate-300">
          Issue verified PDF certificates from pending enrollments and share
          verification links.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Pending Enrollments ({pending.length})
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-6 py-3.5">Course</th>
                  <th className="px-6 py-3.5">Grade</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pending.map((e) => (
                  <tr
                    key={e.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {e.student.name}
                    </td>
                    <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                      {e.course.title}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {e.grade ?? "-"}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <ConfirmForm
                        message="Issue certificate now? The active fee will be debited from your wallet."
                        action={issueCertificateAction}
                        className="inline-block"
                      >
                        <input type="hidden" name="enrollmentId" value={e.id} />
                        <button
                          type="submit"
                          className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-105"
                        >
                          Issue Certificate
                        </button>
                      </ConfirmForm>
                    </td>
                  </tr>
                ))}
                {pending.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No pending enrollments ready for issuance.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Issued Certificates ({issued.length})
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  <th className="px-6 py-3.5">Serial</th>
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-6 py-3.5">Course</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {issued.map((c) => {
                  const course = c.courseSnapshot as { title?: string };
                  return (
                    <tr
                      key={c.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {c.serial}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                        {c.studentName}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                        {course.title}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs">
                        <span className="inline-flex items-center gap-3">
                          <Link
                            className="font-semibold text-indigo-600 underline dark:text-amber-400"
                            href={`/verify/${c.verifyCode}`}
                          >
                            Verify
                          </Link>
                          {c.pdfKey && env.R2_PUBLIC_URL ? (
                            <a
                              className="font-semibold text-indigo-600 underline dark:text-amber-400"
                              href={`${env.R2_PUBLIC_URL}/${c.pdfKey}`}
                              target="_blank"
                              rel="noopener"
                            >
                              PDF
                            </a>
                          ) : !c.pdfKey ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              PDF pending
                            </span>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {issued.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No certificates issued yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
