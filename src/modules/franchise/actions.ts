"use server";

import { applySchema, statusSchema } from "./schemas";
import { db } from "@/lib/infra/db";
import { nextSerial, formatSerial } from "@/lib/serial";
import { isStorageConfigured, putPrivateObject } from "@/lib/infra/storage";
import { sendMail } from "@/lib/infra/mail";
import { rateLimit, clientIp } from "@/lib/infra/ratelimit";
import { emit } from "@/modules/notification/service";

export type ApplyState =
  | { ok: true; applicationNo: string }
  | { ok: false; error: string }
  | null;

const ALLOWED_DOC_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_DOC_BYTES = 5 * 1024 * 1024;

export async function applyAction(
  _prev: ApplyState,
  formData: FormData
): Promise<ApplyState> {
  const ip = await clientIp();
  if (!(await rateLimit(`rl:apply:${ip}`, 3, 300))) {
    return {
      ok: false,
      error: "Bahut saari requests bheji hain. 5 minute baad try karein.",
    };
  }

  const rawEntries = Object.fromEntries(formData.entries());
  const categories = formData
    .getAll("categories")
    .map((v) => String(v).trim())
    .filter(Boolean);

  const parsed = applySchema.safeParse({
    ...rawEntries,
    categories,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Form me kuch galat hai.",
    };
  }

  if (parsed.data.website) {
    return { ok: false, error: "Submission reject hui." };
  }

  const year = new Date().getFullYear();
  const n = await nextSerial(`APP-${year}`);
  const applicationNo = formatSerial("ESV/APP", year, n);

  const files = formData
    .getAll("docs")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (files.length > 4) {
    return { ok: false, error: "Maximum 4 documents upload karein." };
  }

  const docKeys: string[] = [];
  let docsPending = false;

  if (files.length > 0) {
    if (isStorageConfigured()) {
      for (const f of files) {
        if (f.size > MAX_DOC_BYTES) {
          return { ok: false, error: `${f.name} 5MB se bada hai.` };
        }
        if (!ALLOWED_DOC_TYPES.includes(f.type)) {
          return {
            ok: false,
            error: `${f.name}: sirf PDF, JPG ya PNG allowed hai.`,
          };
        }
        const buf = Buffer.from(await f.arrayBuffer());
        const safeName = f.name.replace(/[^\w.-]+/g, "_");
        const key = `franchise-docs/${applicationNo}/${Date.now()}-${safeName}`;
        await putPrivateObject(key, buf, f.type);
        docKeys.push(key);
      }
    } else {
      docsPending = true;
      console.warn(
        "[apply] R2 not configured — docs skip, review par mangwayenge:",
        applicationNo
      );
    }
  }

  try {
    await db.franchise.create({
      data: {
        applicationNo,
        instituteName: parsed.data.instituteName,
        ownerName: parsed.data.ownerName,
        ownerEmail: parsed.data.ownerEmail.toLowerCase(),
        ownerPhone: parsed.data.ownerPhone,
        address: parsed.data.address,
        city: parsed.data.city,
        state: parsed.data.state,
        status: "SUBMITTED",
        docs: {
          keys: docKeys,
          docsPending,
          instituteType: parsed.data.instituteType,
          pincode: parsed.data.pincode,
          categories: parsed.data.categories,
          message: parsed.data.message ?? null,
        },
      },
    });

  } catch (e) {
    console.error("[apply] create failed:", e);
    return {
      ok: false,
      error: "Application save nahi hui. Dobara try karein ya call karein.",
    };
  }

  await emit("franchise.application_submitted", {
    applicationNo,
    instituteName: parsed.data.instituteName,
    ownerEmail: parsed.data.ownerEmail,
    ownerPhone: parsed.data.ownerPhone,
  });

  // TEMP HQ alert — Phase 5 me outbox worker iski jagah lega (ADR-006)
  await sendMail(
    "eduskillvision@gmail.com",
    `New franchise application: ${applicationNo}`,
    `<p><b>${parsed.data.instituteName}</b> (${parsed.data.city}, ${parsed.data.state})</p>
     <p>Owner: ${parsed.data.ownerName} · ${parsed.data.ownerPhone} · ${parsed.data.ownerEmail}</p>
     <p>Application No: ${applicationNo}</p>`
  );

  // Applicant confirmation mail
  await sendMail(
    parsed.data.ownerEmail.toLowerCase(),
    `Application received — ${applicationNo} | EduSkillVision`,
    `<p>Namaste ${parsed.data.ownerName},</p>
     <p><b>${parsed.data.instituteName}</b> ke liye aapki franchise application submit ho gayi hai.</p>
     <p>Application No: <b>${applicationNo}</b><br/>
     Status: <b>SUBMITTED</b></p>
     <p>Review ke baad aapko email par update mil jayega.</p>`
  );


  return { ok: true, applicationNo };
}

export type StatusState =
  | {
    found: true;
    applicationNo: string;
    instituteName: string;
    city: string;
    status: string;
    reviewNote: string | null;
    submittedAt: string;
  }
  | { found: false; error: string }
  | null;

export async function statusAction(
  _prev: StatusState,
  formData: FormData
): Promise<StatusState> {
  const parsed = statusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      found: false,
      error: "Application ID aur mobile number dono sahi bharein.",
    };
  }

  const ip = await clientIp();
  if (!(await rateLimit(`rl:status:${ip}`, 10, 60))) {
    return { found: false, error: "Thodi der baad try karein." };
  }

  const fr = await db.franchise.findUnique({
    where: { applicationNo: parsed.data.applicationNo.toUpperCase() },
    select: {
      applicationNo: true,
      instituteName: true,
      city: true,
      status: true,
      reviewNote: true,
      ownerPhone: true,
      createdAt: true,
    },
  });

  // leak prevention: galat phone par bhi wahi generic message
  if (!fr || fr.ownerPhone !== parsed.data.ownerPhone) {
    return {
      found: false,
      error: "Application ID aur mobile number match nahi hue.",
    };
  }

  return {
    found: true,
    applicationNo: fr.applicationNo!,
    instituteName: fr.instituteName,
    city: fr.city,
    status: fr.status,
    reviewNote: fr.reviewNote,
    submittedAt: fr.createdAt.toISOString(),
  };
}
