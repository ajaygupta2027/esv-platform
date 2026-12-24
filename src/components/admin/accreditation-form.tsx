"use client";

import { saveAccreditationAction } from "@/modules/accreditation/admin.actions";

type Acc = {
  id: string;
  name: string;
  certNo: string | null;
  order: number;
  showOnCert: boolean;
  validFrom: Date | null;
  validTo: Date | null;
  logoKey: string;
} | null;

const d = (v: Date | null | undefined) => (v ? v.toISOString().slice(0, 10) : "");

export function AccreditationForm({
  acc,
  error,
  logoUrl,
}: {
  acc: Acc;
  error?: string | null;
  logoUrl?: string | null;
}) {
  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <form
      action={saveAccreditationAction}
      className="max-w-xl space-y-4 rounded-xl border border-navy-900/10 bg-white p-6"
    >
      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {acc && <input type="hidden" name="id" value={acc.id} />}
      <div>
        <label className="text-sm font-medium">
          Name (certificate par yahi chhapega)
        </label>
        <input
          name="name"
          required
          defaultValue={acc?.name}
          placeholder="ISO 9001:2015 Certified"
          className={input}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium">
            Certificate / registration no.
          </label>
          <input
            name="certNo"
            defaultValue={acc?.certNo ?? ""}
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium">
            Order (cert par sequence)
          </label>
          <input
            name="order"
            type="number"
            defaultValue={acc?.order ?? 0}
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium">Valid from</label>
          <input
            name="validFrom"
            type="date"
            defaultValue={d(acc?.validFrom)}
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium">Valid to</label>
          <input
            name="validTo"
            type="date"
            defaultValue={d(acc?.validTo)}
            className={input}
          />
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Logo (SVG/PNG, ≤1MB)</label>
        <input
          name="logo"
          type="file"
          accept=".svg,.png"
          className="mt-1 block text-sm"
        />
        {logoUrl && (
          <img src={logoUrl} alt="current logo" className="mt-2 h-10" />
        )}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="showOnCert"
          defaultChecked={acc?.showOnCert ?? true}
          className="accent-navy-900"
        />{" "}
        Certificates par dikhayein
      </label>
      <button
        type="submit"
        className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-700"
      >
        Save
      </button>
    </form>
  );
}
