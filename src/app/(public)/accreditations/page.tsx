import type { Metadata } from "next";
import { db } from "@/lib/infra/db";

export const metadata: Metadata = { title: "Registrations & accreditations" };

export default async function AccreditationsPage() {
  const items = await db.accreditation.findMany({ orderBy: { order: "asc" } });

  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-navy-900">
        Registrations &amp; accreditations
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-navy-700/80">
        ESV certificates par chhapne wali har registration yahan listed hai.
        Nayi registration complete hone par wo is list me aur uske baad issue
        hone wale certificates par add hoti hai — purane certificates apne
        issue-date wale set ke saath valid rehte hain.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-navy-900/10 bg-white p-6"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 font-display text-sm font-bold text-gold-300">
              {a.name
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 3)}
            </div>
            <p className="mt-4 font-semibold text-navy-900">{a.name}</p>
            <p className="mt-1 text-xs text-navy-700/60">
              {a.certNo ? `Certificate no. ${a.certNo}` : "Registration active"}
            </p>
            {a.showOnCert && (
              <p className="mt-2 text-xs font-semibold text-gold-600">
                Certificates par displayed
              </p>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
