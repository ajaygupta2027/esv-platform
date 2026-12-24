import Link from "next/link";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="text-center">
        <p className="font-display text-4xl font-bold text-navy-900">
          Edu<span className="text-gold-500">Skill</span>Vision
        </p>
        <p className="mt-3 text-sm text-navy-700/80">
          Public website Phase 1 me launch hogi. Verify:{" "}
          <Link className="underline" href="/verify/demo">
            /verify
          </Link>
        </p>
      </div>
    </main>
  );
}
