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
    <p
      role="status"
      className={`mb-4 rounded-md px-3 py-2 text-sm ${
        error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
      }`}
    >
      {error ?? `Ho gaya: ${ok}`}
    </p>
  );
}

const BADGE: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700",
  UNDER_REVIEW: "bg-amber-50 text-amber-700",
  APPROVED: "bg-green-50 text-green-700",
  REJECTED: "bg-red-50 text-red-700",
  CHANGES_REQUESTED: "bg-amber-50 text-amber-800",
  SUSPENDED: "bg-red-50 text-red-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        BADGE[status] ?? "bg-gray-100 text-gray-700"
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
    <div className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 && (
        <Link
          className="underline"
          href={`${base}?${query ? `${query}${sep}` : ""}page=${page - 1}`}
        >
          ← Prev
        </Link>
      )}
      <span className="text-navy-700/70">
        Page {page} / {pages}
      </span>
      {page < pages && (
        <Link
          className="underline"
          href={`${base}?${query ? `${query}${sep}` : ""}page=${page + 1}`}
        >
          Next →
        </Link>
      )}
    </div>
  );
}
