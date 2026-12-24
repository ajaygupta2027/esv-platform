"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function VerifyForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  return (
    <form
      className={
        compact ? "flex w-full max-w-md gap-2" : "flex w-full max-w-lg gap-2"
      }
      onSubmit={(e) => {
        e.preventDefault();
        const c = code.trim();
        if (c.length < 6) {
          setErr("Certificate number / verify code poora bharein.");
          return;
        }
        router.push(`/verify/${encodeURIComponent(c)}`);
      }}
    >
      <input
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setErr("");
        }}
        placeholder="e.g. ESV/2026/0001 ya verify code"
        aria-label="Certificate number"
        className="w-full rounded-md border border-navy-900/20 bg-white px-3 py-2.5 text-sm text-navy-900 focus:border-gold-500 focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
      >
        Verify
      </button>
      {err && <p className="sr-only">{err}</p>}
    </form>
  );
}
