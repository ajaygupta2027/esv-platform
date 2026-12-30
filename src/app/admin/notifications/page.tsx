import Link from "next/link";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { resendLogAction } from "@/modules/notification/actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminNotifications({ searchParams }: Props) {
  const sp = await searchParams;
  const [templates, logs] = await Promise.all([
    db.notificationTemplate.findMany({ orderBy: [{ eventKey: "asc" }, { channel: "asc" }] }),
    db.notificationLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">Notification console</h1>
      <Banner ok={sp.ok} error={sp.error} />

      <h2 className="mt-6 font-semibold text-navy-900">Templates</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr><th className="px-4 py-2">Event</th><th className="px-4 py-2">Channel</th><th className="px-4 py-2">WA template</th><th className="px-4 py-2">Active</th><th className="px-4 py-2"></th></tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 font-mono text-xs">{t.eventKey}</td>
                <td className="px-4 py-2">{t.channel}</td>
                <td className="px-4 py-2 font-mono text-xs">{t.providerTemplateId ?? (t.channel === "WHATSAPP" ? "⚠ not mapped" : "—")}</td>
                <td className="px-4 py-2">{t.active ? "✓" : "—"}</td>
                <td className="px-4 py-2"><Link className="text-xs underline" href={`/admin/notifications/${t.id}`}>edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 font-semibold text-navy-900">Delivery logs (last 100)</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-xs uppercase tracking-wider text-navy-700/70">
            <tr><th className="px-4 py-2">Time</th><th className="px-4 py-2">Event</th><th className="px-4 py-2">Channel</th><th className="px-4 py-2">To</th><th className="px-4 py-2">Status</th><th className="px-4 py-2"></th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-navy-900/5">
                <td className="px-4 py-2 text-xs">{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 font-mono text-xs">{l.eventKey}</td>
                <td className="px-4 py-2">{l.channel}</td>
                <td className="px-4 py-2 text-xs">{l.to}</td>
                <td className={`px-4 py-2 text-xs font-semibold ${l.status === "SENT" ? "text-green-700" : l.status === "SKIPPED" ? "text-amber-700" : "text-red-700"}`}>
                  {l.status}{l.error ? ` (${l.error})` : ""}
                </td>
                <td className="px-4 py-2">
                  {l.channel !== "INAPP" && (
                    <ConfirmForm message="Ye notification dobara bhejein?" action={resendLogAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <button className="text-xs underline">resend</button>
                    </ConfirmForm>
                  )}
                </td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-navy-700/60">Abhi koi delivery nahi.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}