// src/app/admin/pricing/page.tsx
import { getPriceConfig, getPriceHistory } from "@/modules/settings/service";
import { updatePriceAction } from "@/modules/settings/admin.actions";
import { Banner } from "@/components/admin/bits";
import { db } from "@/lib/infra/db";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PricingPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [config, history] = await Promise.all([
    getPriceConfig(),
    getPriceHistory(),
  ]);

  const categoriesWithCourses = await db.category.findMany({
    where: { active: true },
    include: {
      subCategories: {
        where: { active: true },
        include: { courses: { where: { active: true }, orderBy: { title: "asc" } } },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Billing Policy
        </p>
        <h1 className="mt-1 text-2xl font-bold">Certificate Pricing</h1>
        <p className="mt-1 text-sm text-slate-300">
          Configure per-certificate wallet charges and inspect revision history.
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Current Price
          </p>
          <p className="mt-1 font-mono text-4xl font-bold text-slate-900 dark:text-white">
            ₹{((config?.valuePaise ?? 0) / 100).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Effective:{" "}
            {config
              ? new Date(config.effectiveFrom).toLocaleDateString("en-IN")
              : "-"}
            {config?.note ? ` · ${config.note}` : ""}
          </p>

          <form action={updatePriceAction} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Price (INR per certificate)
              </label>
              <input
                name="rupees"
                required
                placeholder="250"
                className={input}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Effective Date
              </label>
              <input
                name="effectiveFrom"
                type="date"
                required
                min={tomorrow.toISOString().slice(0, 10)}
                className={input}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Notice Note
              </label>
              <input
                name="note"
                placeholder="Revised per-certificate rate"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105"
            >
              Update Price
            </button>
          </form>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Super Admin only. Partner notifications are queued via the outbox
            worker.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Price History
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2">Old</th>
                  <th className="py-2">New</th>
                  <th className="py-2">Changed</th>
                  <th className="py-2 text-right">Notice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                      ₹{(h.oldPaise / 100).toFixed(2)}
                    </td>
                    <td className="py-2.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      ₹{(h.newPaise / 100).toFixed(2)}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {new Date(h.changedAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-2.5 text-right text-xs text-slate-600 dark:text-slate-300">
                      {h.noticeSent ? "Sent" : "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <h2 className="mt-10 font-semibold text-navy-900">Category-wise Fee Breakdown</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
              <tr><th className="px-4 py-2">Category</th><th className="px-4 py-2">Sub-Category</th><th className="px-4 py-2">Course</th><th className="px-4 py-2 text-right">Total</th></tr>
            </thead>
            <tbody>
              {categoriesWithCourses.map((cat) =>
                cat.subCategories.map((sub) =>
                  sub.courses.map((c) => (
                    <tr key={c.id} className="border-t border-navy-900/5">
                      <td className="px-4 py-2 font-semibold">{cat.name}</td>
                      <td className="px-4 py-2">{sub.name}</td>
                      <td className="px-4 py-2">{c.title}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{(c.totalFeePaise / 100).toLocaleString("en-IN")}</td>
                    </tr>
                  ))
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
