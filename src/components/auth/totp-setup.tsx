"use client";

import { useState, useEffect } from "react";
import { generateTotpSecret, enableTotpAction, disableTotpAction } from "@/modules/auth/totp.actions";
import type { TotpSetupData } from "@/modules/auth/totp.actions";

export function TotpSetup({ hasTotp }: { hasTotp: boolean }) {
  const [setup, setSetup] = useState<TotpSetupData | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [loading, setLoading] = useState(false);

  async function startSetup() {
    setLoading(true);
    const data = await generateTotpSecret();
    setSetup(data);
    setShowSetup(true);
    setLoading(false);
  }

  if (hasTotp) {
    return (
      <form action={disableTotpAction} className="space-y-4 rounded-xl border border-navy-900/10 bg-white p-6">
        <div>
          <p className="font-semibold text-navy-900">2-Step Verification (TOTP)</p>
          <p className="mt-1 text-sm text-green-700">✓ Enabled — har login par code chahiye</p>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="code">
            Disable karne ke liye current code daalein
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            className="mt-1 w-32 rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
          />
        </div>
        <button className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
          2FA disable karein
        </button>
      </form>
    );
  }

  if (showSetup && setup) {
    return (
      <form action={enableTotpAction} className="space-y-4 rounded-xl border border-navy-900/10 bg-white p-6">
        <input type="hidden" name="secret" value={setup.secret} />
        <div>
          <p className="font-semibold text-navy-900">2-Step Verification setup</p>
          <p className="mt-1 text-sm text-navy-700/70">
            Google Authenticator, Authy, ya koi bhi TOTP app se ye QR scan karein:
          </p>
          <img src={setup.qrDataUrl} alt="TOTP QR" className="mt-3 w-48 rounded" />
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer text-navy-700 underline">
              QR scan nahi kar sakte? Manual code copy karein
            </summary>
            <code className="mt-1 block break-all rounded bg-paper p-2 font-mono text-xs">
              {setup.secret}
            </code>
          </details>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="code">
            App se 6-digit code daalein (verification ke liye)
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            className="mt-1 w-32 rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-300"
          >
            2FA enable karein
          </button>
          <button
            type="button"
            onClick={() => { setShowSetup(false); setSetup(null); }}
            className="rounded-md border border-navy-900/20 px-4 py-2 text-sm font-semibold hover:bg-white"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="rounded-xl border border-navy-900/10 bg-white p-6">
      <p className="font-semibold text-navy-900">2-Step Verification (TOTP)</p>
      <p className="mt-1 text-sm text-navy-700/70">
        Extra security layer — login ke baad authenticator app se code verify hoga.
      </p>
      <button
        onClick={startSetup}
        disabled={loading}
        className="mt-3 rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
      >
        {loading ? "Generating…" : "2FA setup karein"}
      </button>
    </div>
  );
}