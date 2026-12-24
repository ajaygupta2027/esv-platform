"use client";

import { useActionState } from "react";
import { contactAction, type ContactState } from "@/modules/contact/actions";

export function ContactForm() {
  const [state, formAction, pending] = useActionState<ContactState, FormData>(
    contactAction,
    null
  );

  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-navy-900/10 bg-white p-6"
    >
      {state && (
        <p
          role="status"
          className={`rounded-md px-3 py-2 text-sm ${
            state.ok
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium" htmlFor="name">
            Name
          </label>
          <input id="name" name="name" required className={input} />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" required className={input} />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="phone">
          Mobile (optional)
        </label>
        <input id="phone" name="phone" maxLength={10} className={input} />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="message">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          className={input}
        />
      </div>

      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
      >
        {pending ? "Bheja ja raha hai..." : "Message bhejein"}
      </button>
    </form>
  );
}
