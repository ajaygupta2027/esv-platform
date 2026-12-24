import { Download } from "lucide-react";
import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { env } from "@/lib/env";
import { CopyLink } from "@/components/student/copy-link";

export default async function StudentHome() {
  const session = await auth();
  const student = session?.user?.id
    ? await db.student.findFirst({
      where: { user: { is: { id: session.user.id } } },
      include: {
        franchise: { select: { code: true, instituteName: true } },
        enrollments: {
          include: { course: true, certificate: true },
          orderBy: { createdAt: "desc" },
        },
      },
    })
    : null;

  if (!student) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Student profile not found. Please contact your affiliated centre.
      </div>
    );
  }

  const certs = student.enrollments.filter((e) => e.certificate);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Verified Credentials
        </p>
        <h1 className="mt-1 text-2xl font-bold">My Certificates</h1>
        <p className="mt-1 text-sm text-slate-300">
          Centre: {student.franchise.instituteName}{" "}
          <span className="font-mono text-xs text-amber-300">
            ({student.franchise.code})
          </span>
        </p>
      </div>

      {certs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          No certificates have been issued yet. Your credentials will appear here
          once your centre completes issuance.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {certs.map((e) => {
            const cert = e.certificate!;
            const verifyUrl = `${env.APP_URL}/verify/${cert.verifyCode}`;

            return (
              <div
                key={cert.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {e.course.title}
                </p>

                <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {cert.serial} · Issued{" "}
                  {new Date(cert.issuedAt).toLocaleDateString("en-IN")}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {cert.pdfKey && env.R2_PUBLIC_URL && (
                    <a
                      href={`${env.R2_PUBLIC_URL}/${cert.pdfKey}`}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0b132b] to-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </a>
                  )}
                  <CopyLink url={verifyUrl} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
