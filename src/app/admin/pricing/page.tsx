import { getPriceConfig, getPriceHistory } from "@/modules/settings/service";
import { updatePriceAction } from "@/modules/settings/admin.actions";
import { Banner } from "@/components/admin/bits";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PricingPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [config, history] = await Promise.all([
    getPriceConfig(),
    getPriceHistory(),
  ]);
  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Certificate pricing
      </h1>
      <Banner ok={sp.ok} error={sp.error} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="rounded-xl border border-navy-900/10 bg-white p-6">
          <p className="text-sm text-navy-700/70">Current price</p>
          <p className="font-display text-4xl font-bold text-navy-900">
            ₹{((config?.valuePaise ?? 0) / 100).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-navy-700/60">
            Effective:{" "}
            {config
              ? new Date(config.effectiveFrom).toLocaleDateString("en-IN")
              : "-"}
            {config?.note ? ` · ${config.note}` : ""}
          </p>

          <form action={updatePriceAction} className="mt-6 space-y-3">
            <div>
              <label className="text-sm font-medium">
                Nayi price (per certificate)
              </label>
              <input
                name="rupees"
                required
                placeholder="250"
                className={input}
              />
            </div>
            <div>
              <label className="text-sm font-medium">
                Effective date (partners ko notice milega)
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
              <label className="text-sm font-medium">
                Note (notice me bheja jayega)
              </label>
              <input
                name="note"
                placeholder="jaise: 1 Jan se nayi pricing"
                className={input}
              />
            </div>
            <button
              type="submit"
              className="rounded-md bg-gold-500 px-5 py-2 text-sm font-bold text-navy-950 hover:bg-gold-300"
            >
              Price update karein
            </button>
          </form>
          <p className="mt-3 text-xs text-navy-700/60">
            Sirf Super Admin. Update hote hi sab partners ko Email + WhatsApp
            notice Phase 5 worker se jayega (noticeSent flag).
          </p>
        </section>

        <section className="rounded-xl border border-navy-900/10 bg-white p-6">
          <h2 className="font-semibold text-navy-900">History</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-navy-700/70">
              <tr>
                <th className="py-1">Old</th>
                <th className="py-1">New</th>
                <th className="py-1">Effective</th>
                <th className="py-1">Notice</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-t border-navy-900/5">
                  <td className="py-2">{h.oldPaise / 100}</td>
                  <td className="py-2 font-semibold">{h.newPaise / 100}</td>
                  <td className="py-2 text-xs">
                    {new Date(h.changedAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className="py-2 text-xs">
                    {h.noticeSent ? "sent" : "pending"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
