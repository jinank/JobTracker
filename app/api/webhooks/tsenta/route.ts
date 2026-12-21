import { NextResponse } from "next/server";
import { webhooks, WebhookSignatureError } from "@tsenta/sdk";
import { getTsentaWebhookSecret } from "@/lib/tsenta/config";
import {
  findApplicationByTsentaId,
  syncApplicationFromTsenta,
} from "@/lib/tsenta/applications";

export const runtime = "nodejs";

/**
 * Status changes for Auto Apply applications. Deliveries can repeat and arrive out of order,
 * so an event is only a signal: the application's current state is read back before saving.
 */
export async function POST(request: Request) {
  const secret = getTsentaWebhookSecret();
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const payload = await request.arrayBuffer();
  const signature = request.headers.get("x-tsenta-signature") ?? "";

  let applicationId: string;
  try {
    const event = await webhooks.constructEvent(payload, signature, secret);
    applicationId = event.applicationId;
  } catch (err) {
    if (err instanceof WebhookSignatureError) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  const row = await findApplicationByTsentaId(applicationId);
  if (!row) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const updated = await syncApplicationFromTsenta(row);
  return NextResponse.json({ ok: true, id: updated.id, status: updated.status });
}
