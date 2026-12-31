import { db } from "@/lib/infra/db";
import { emit } from "@/modules/notification/service";

export async function processRenewals(): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const graceDays = Number((await db.appSetting.findUnique({ where: { key: "GRACE_PERIOD_DAYS" } }))?.value ?? 15);

    // 1. Send Reminders (90, 60, 30, 7 days before)
    const reminderDays = [90, 60, 30, 7];
    for (const days of reminderDays) {
        const targetDate = new Date(today);
        targetDate.setDate(targetDate.getDate() + days);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);

        const dueFranchises = await db.franchise.findMany({
            where: {
                renewalStatus: "CURRENT",
                renewalDueAt: { gte: targetDate, lt: nextDay },
            },
            select: { id: true, code: true, instituteName: true, ownerEmail: true, ownerPhone: true, renewalDueAt: true },
        });

        for (const fr of dueFranchises) {
            // Duplicate prevention: check if reminder already sent today for this day
            const existingLog = await db.notificationLog.findFirst({
                where: {
                    eventKey: "renewal.reminder",
                    to: fr.ownerEmail ?? "",
                    createdAt: { gte: today, lt: nextDay },
                },
            });
            if (existingLog) continue;

            await emit("renewal.reminder", {
                franchiseId: fr.id,
                daysRemaining: days,
                dueDate: fr.renewalDueAt?.toISOString(),
                instituteName: fr.instituteName,
                code: fr.code,
                ownerEmail: fr.ownerEmail,
                ownerPhone: fr.ownerPhone,
            });
        }
    }

    // 2. Move CURRENT -> DUE (if due date passed but within grace)
    await db.franchise.updateMany({
        where: { renewalStatus: "CURRENT", renewalDueAt: { lt: today } },
        data: { renewalStatus: "DUE" },
    });

    // 3. Move DUE -> GRACE (if grace period started)
    const graceStart = new Date(today);
    graceStart.setDate(graceStart.getDate() - graceDays);
    await db.franchise.updateMany({
        where: { renewalStatus: "DUE", renewalDueAt: { lt: graceStart } },
        data: { renewalStatus: "GRACE" },
    });

    // 4. Move GRACE -> LAPSED (if grace period ended)
    const lapseDate = new Date(today);
    lapseDate.setDate(lapseDate.getDate() - graceDays);
    await db.franchise.updateMany({
        where: { renewalStatus: "GRACE", renewalDueAt: { lt: lapseDate } },
        data: { renewalStatus: "LAPSED" },
    });

    console.log("[renewal-cron] Processed at", new Date().toISOString());
}