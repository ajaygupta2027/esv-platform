"use client";

import { useActionState } from "react";
import Link from "next/link";
import { applyAction, type ApplyState } from "@/modules/franchise/actions";

export function ApplyForm({ categories }: { categories: string[] }) {
  const [state, formAction, pending] = useActionState<ApplyState, FormData>(
    applyAction,
    null
  );

  if (state?.ok) {
    return (
      <div className="rounded-xl border border-gold-500/40 bg-gold-500/10 p-6">
        <p className="font-display text-xl font-bold text-navy-900">
          Application submit ho gayi
        </p>
        <p className="mt-2 text-sm text-navy-700">
          Aapki Application ID: <b className="font-mono">{state.applicationNo}</b>
        </p>
        <p className="mt-1 text-sm text-navy-700">
          Is ID ko save rakhein status isi se track hoga. Review 3-5 working din me
          hota hai.
        </p>
        <Link
          href="/franchise/status"
          className="mt-4 inline-block rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
        >
          Status track karein
        </Link>
      </div>
    );
  }

  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";
  const label = "text-sm font-medium text-navy-900";

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-navy-900/10 bg-white p-6 shadow-sm"
    >
      {state && !state.ok && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={label} htmlFor="instituteName">
            Institute / business name
          </label>
          <input
            id="instituteName"
            name="instituteName"
            required
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="instituteType">
            Institute type
          </label>
          <input
            id="instituteType"
            name="instituteType"
            required
            placeholder="Computer academy, coaching, salon..."
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="ownerName">
            Owner name
          </label>
          <input id="ownerName" name="ownerName" required className={input} />
        </div>
        <div>
          <label className={label} htmlFor="ownerEmail">
            Email
          </label>
          <input
            id="ownerEmail"
            name="ownerEmail"
            type="email"
            required
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="ownerPhone">
            Mobile (WhatsApp)
          </label>
          <input
            id="ownerPhone"
            name="ownerPhone"
            inputMode="numeric"
            maxLength={10}
            required
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="pincode">
            Pincode
          </label>
          <input
            id="pincode"
            name="pincode"
            inputMode="numeric"
            maxLength={6}
            required
            className={input}
          />
        </div>
      </div>

      <div>
        <label className={label} htmlFor="address">
          Full address
        </label>
        <textarea
          id="address"
          name="address"
          required
          rows={2}
          className={input}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={label} htmlFor="city">
            City / District
          </label>
          <input id="city" name="city" required className={input} />
        </div>
        <div>
          <label className={label} htmlFor="state">
            State
          </label>
          <input id="state" name="state" required className={input} />
        </div>
      </div>

      <fieldset>
        <legend className={label}>
          Course categories jo aap chalate hain / chalana chahte hain
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {categories.map((c) => (
            <label
              key={c}
              className="flex items-center gap-2 text-sm text-navy-700"
            >
              <input
                type="checkbox"
                name="categories"
                value={c}
                className="accent-navy-900"
              />
              {c}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className={label} htmlFor="message">
          Kuch aur batana chahte hain? (optional)
        </label>
        <textarea id="message" name="message" rows={3} className={input} />
      </div>

      <div>
        <label className={label} htmlFor="docs">
          Documents (optional abhi PDF/JPG/PNG, max 4 x 5MB)
        </label>
        <input
          id="docs"
          name="docs"
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          className="mt-1 block text-sm"
        />
        <p className="mt-1 text-xs text-navy-700/60">
          Review ke time KYB documents mangwaye ja sakte hain.
        </p>
      </div>

      {/* honeypot - insaan ko dikhta nahi */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-gold-500 px-4 py-3 text-sm font-bold text-navy-950 transition hover:bg-gold-300 disabled:opacity-60"
      >
        {pending ? "Submit ho raha hai..." : "Franchise ke liye apply karein"}
      </button>
    </form>
  );
}
