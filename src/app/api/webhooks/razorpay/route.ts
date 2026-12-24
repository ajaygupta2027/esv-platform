import { NextResponse } from "next/server";
import { settleFromWebhook } from "@/modules/payment/service";

export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const result = await settleFromWebhook(raw, signature);
  if (!result.ok) {
    return NextResponse.json({ ok: false }, { status: result.status ?? 400 });
  }
  return NextResponse.json({ ok: true });
}
