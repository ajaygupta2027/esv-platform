"use client";

import { useActionState } from "react";
import { statusAction, type StatusState } from "@/modules/franchise/actions";

const STEPS = ["Submitted", "Under review", "Decision"] as const;

function stepIndex(status: string): number {
  if (status === "SUBMITTED") return 0;
  if (status === "UNDER_REVIEW") return 1;
  return 2;
}

const DECISION_LABEL: Record<string, string> = {
  APPROVED: "Approved - affiliation certificate issue ho gaya",
  REJECTED: "Reject hui",
  CHANGES_REQUESTED: "Changes chahiye — note dekhein",
};

export function StatusForm() {
  const [state, formAction, pending] = useActionState<StatusState, FormData>(
    statusAction,
    null
  );

  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <div className="space-y-5">
      <form
        action={formAction}
        className="grid gap-4 rounded-xl border border-navy-900/10 bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <label className="text-sm font-medium" htmlFor="applicationNo">
            Application ID
          </label>
          <input
            id="applicationNo"
            name="applicationNo"
            required
            placeholder="ESV/APP/2026/0001"
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="ownerPhone">
            Registered mobile
          </label>
          <input
            id="ownerPhone"
            name="ownerPhone"
            maxLength={10}
            inputMode="numeric"
            required
            className={input}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
        >
          {pending ? "..." : "Status dekhein"}
        </button>
      </form>

      {state && !state.found && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      {state?.found && (
        <div className="rounded-xl border border-navy-900/10 bg-white p-6">
          <p className="font-display text-lg font-bold text-navy-900">
            {state.instituteName}, {state.city}
          </p>
          <p className="mt-1 font-mono text-xs text-navy-700/70">
            {state.applicationNo}
          </p>

          <ol className="mt-5 flex items-center gap-2">
            {STEPS.map((s, i) => {
              const done = i <= stepIndex(state.status);
              return (
                <li key={s} className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      done ? "bg-gold-500" : "bg-navy-900/15"
                    }`}
                  />
                  <span
                    className={`text-sm ${
                      done ? "font-semibold text-navy-900" : "text-navy-700/50"
                    }`}
                  >
                    {s}
                  </span>
                  {i < STEPS.length - 1 && (
                    <span className="h-px w-6 bg-navy-900/15" />
                  )}
                </li>
              );
            })}
          </ol>

          {stepIndex(state.status) === 2 && (
            <p
              className={`mt-4 text-sm font-semibold ${
                state.status === "APPROVED" ? "text-green-700" : "text-red-700"
              }`}
            >
              {DECISION_LABEL[state.status] ?? state.status}
            </p>
          )}

          {state.reviewNote && state.status !== "APPROVED" && (
            <p className="mt-2 rounded-md bg-paper px-3 py-2 text-sm text-navy-700">
              {state.reviewNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
