import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold">403</h1>
      <p className="text-sm text-slate-600">
        Is section ke liye aapke paas access nahi hai.
      </p>
      <div className="flex gap-3 text-sm">
        <Link href="/login" className="underline">
          Login
        </Link>
        <Link href="/" className="underline">
          Home
        </Link>
      </div>
    </main>
  );
}
