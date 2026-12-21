import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import {
  AUTO_APPLY_METADATA_USER_KEY,
  fulfillAutoApplyCheckout,
  isAutoApplyPaymentMetadata,
} from "@/lib/autoApplyCheckout";

export const runtime = "nodejs";

type DodoEventPayload = {
  type?: string;
  data?: {
    metadata?: Record<string, string>;
    payment_id?: string;
    checkout_session_id?: string;
    total_amount?: number;
    currency?: string;
    status?: string;
    [key: string]: unknown;
  };
};

export async function POST(request: Request) {
  const secret =
    process.env.DODO_PAYMENTS_WEBHOOK_SECRET?.trim() ||
    process.env.DODO_PAYMENTS_WEBHOOK_KEY?.trim();
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 500 });
  }

  const rawBody = await request.text();
  const headers = {
    "webhook-id": request.headers.get("webhook-id") ?? "",
    "webhook-signature": request.headers.get("webhook-signature") ?? "",
    "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
  };

  try {
    const wh = new Webhook(secret);
    await wh.verify(rawBody, headers);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: DodoEventPayload;
  try {
    event = JSON.parse(rawBody) as DodoEventPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (event.type !== "payment.succeeded") {
    return NextResponse.json({ received: true });
  }

  const data = event.data ?? {};
  const metadata = data.metadata ?? {};
  if (!isAutoApplyPaymentMetadata(metadata)) {
    return NextResponse.json({ received: true });
  }

  const userId = metadata[AUTO_APPLY_METADATA_USER_KEY];
  const checkoutSessionId =
    (typeof data.checkout_session_id === "string" && data.checkout_session_id) || null;
  const paymentId = (typeof data.payment_id === "string" && data.payment_id) || null;

  if (!userId || !checkoutSessionId) {
    return NextResponse.json({ received: true });
  }

  const amountMinor =
    typeof data.total_amount === "number" ? Math.round(data.total_amount) : 0;
  const currency = typeof data.currency === "string" ? data.currency : "usd";

  await fulfillAutoApplyCheckout({
    userId,
    checkoutSessionId,
    paymentId,
    amountMinor,
    currency,
  });

  return NextResponse.json({ received: true });
}