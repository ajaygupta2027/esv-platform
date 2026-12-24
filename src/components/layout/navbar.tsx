"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/courses", label: "Courses" },
  { href: "/accreditations", label: "Accreditations" },
  { href: "/franchise/apply", label: "Franchise" },
  { href: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-900/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-display text-xl font-bold text-navy-900">
          Edu<span className="text-gold-500">Skill</span>Vision
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm transition ${
                pathname === l.href
                  ? "font-semibold text-navy-900"
                  : "text-navy-700/80 hover:text-navy-900"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/verify"
            className="rounded-md bg-gold-500 px-3.5 py-2 text-sm font-semibold text-navy-950 transition hover:bg-gold-300"
          >
            Verify certificate
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-md border border-navy-900/20 px-3 py-1.5 text-sm md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          Menu
        </button>
      </div>

      {open && (
        <nav className="border-t border-navy-900/10 bg-white px-4 py-3 md:hidden">
          {[...LINKS, { href: "/verify", label: "Verify certificate" }].map(
            (l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-navy-900"
              >
                {l.label}
              </Link>
            )
          )}
        </nav>
      )}
    </header>
  );
}
