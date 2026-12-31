import Link from "next/link";

export function Banner({
  ok,
  error,
}: {
  ok?: string | null;
  error?: string | null;
}) {
  if (!ok && !error) return null;
  return (
    <div
      role="status"
      className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
        error
          ? "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
          : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
      }`}
    >
      {error ?? `Completed: ${ok?.replace(/-/g, " ")}`}
    </div>
  );
}

const BADGE: Record<string, string> = {
  SUBMITTED:
    "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  UNDER_REVIEW:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  APPROVED:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  CHANGES_REQUESTED:
    "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300",
  SUSPENDED: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        BADGE[status] ??
        "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {status.replace(/_/g, " ").toLowerCase()}
    </span>
  );
}

export function Pager({
  page,
  total,
  take,
  base,
  query = "",
}: {
  page: number;
  total: number;
  take: number;
  base: string;
  query?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / take));
  const sep = query ? "&" : "?";

  return (
    <div className="mt-5 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
      {page > 1 && (
        <Link
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          href={`${base}?${query ? `${query}${sep}` : ""}page=${page - 1}`}
        >
          Previous
        </Link>
      )}
      <span>
        Page <strong className="text-slate-900 dark:text-white">{page}</strong> of{" "}
        <strong className="text-slate-900 dark:text-white">{pages}</strong>
      </span>
      {page < pages && (
        <Link
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          href={`${base}?${query ? `${query}${sep}` : ""}page=${page + 1}`}
        >
          Next
        </Link>
      )}
    </div>
  );
}


export function TestBadge() {
  return (
    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
      TEST
    </span>
  );
}