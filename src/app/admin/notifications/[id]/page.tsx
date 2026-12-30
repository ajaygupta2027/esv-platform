import { notFound } from "next/navigation";
import { db } from "@/lib/infra/db";
import { saveTemplateAction } from "@/modules/notification/actions";

type Props = { params: Promise<{ id: string }> };

export default async function EditTemplatePage({ params }: Props) {
  const { id } = await params;
  const t = await db.notificationTemplate.findUnique({ where: { id } });
  if (!t) notFound();
  const input =
    "mt-1 w-full rounded-md border border-navy-900/20 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <>
      <h1 className="font-display text-2xl font-bold text-navy-900">
        Template: {t.eventKey} · {t.channel}
      </h1>
      <p className="mt-2 text-xs text-navy-700/60">
        Vars:{" "}
        {
          "{{instituteName}} {{code}} {{amount}} {{balance}} {{studentName}} {{courseTitle}} {{serial}} {{verifyUrl}} {{oldPrice}} {{newPrice}} {{effectiveDate}} {{note}} {{reason}} {{loginUrl}} {{applicationNo}} {{ownerName}} {{ownerPhone}} {{name}} {{email}} {{message}} {{rzpPaymentId}}"
        }
      </p>
      <form
        action={saveTemplateAction}
        className="mt-6 max-w-2xl space-y-4 rounded-xl border border-navy-900/10 bg-white p-6"
      >
        <input type="hidden" name="id" value={t.id} />
        <div>
          <label className="text-sm font-medium">
            Subject (email/in-app title)
          </label>
          <input
            name="subject"
            defaultValue={t.subject ?? ""}
            className={input}
          />
        </div>
        <div>
          <label className="text-sm font-medium">
            Body ({"{{vars}}"} allowed)
          </label>
          <textarea
            name="body"
            rows={6}
            required
            defaultValue={t.body}
            className={input}
          />
        </div>
        {t.channel === "WHATSAPP" && (
          <div>
            <label className="text-sm font-medium">
              Fast2SMS approved template ID
            </label>
            <input
              name="providerTemplateId"
              defaultValue={t.providerTemplateId ?? ""}
              placeholder="Meta approval ke baad yahan paste karein"
              className={input}
            />
            <p className="mt-1 text-xs text-navy-700/60">
              Khali chhoda to WhatsApp send SKIPPED hoga (log me dikhega).
            </p>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={t.active}
            className="accent-navy-900"
          />{" "}
          Active
        </label>
        <button className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-700">
          Save template
        </button>
      </form>
    </>
  );
}