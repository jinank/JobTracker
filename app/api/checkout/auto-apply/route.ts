import { NextResponse } from "next/server";
import {
  AUTO_APPLY_METADATA_KIND_KEY,
  AUTO_APPLY_METADATA_USER_KEY,
  fulfillAutoApplyCheckout,
  isAutoApplyPaymentMetadata,
} from "@/lib/autoApplyCheckout";
import { AUTO_APPLY_CHECKOUT_KIND } from "@/lib/autoApplyPack";
import { getAutoApplyCredits } from "@/lib/autoApplyCredits";
import { dodoClient, formatDodoCheckoutError, isDodoPaymentsConfigured } from "@/lib/dodo/client";
import {
  autoApplyProductId,
  detectAutoApplyCurrency,
  isAutoApplyCurrency,
  type AutoApplyCurrency,
} from "@/lib/payments/autoApplyCurrency";
import { getAppUser } from "@/lib/requirePaid";

export const runtime = "nodejs";

const RETURN_PATH = "/find-internships";

function readMetadata(metadata: Record<string, unknown>): { kind: string | null; userId: string | null } {
  const kind = metadata[AUTO_APPLY_METADATA_KIND_KEY];
  const userId = metadata[AUTO_APPLY_METADATA_USER_KEY];
  return {
    kind: typeof kind === "string" ? kind : null,
    userId: typeof userId === "string" ? userId : null,
  };
}

/** Starts a one-time Dodo checkout for one pack of Auto Apply credits. */
export async function POST(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!isDodoPaymentsConfigured()) {
    return NextResponse.json(
      { error: "Buying credits is not available right now." },
      { status: 503 }
    );
  }

  let bodyCurrency: AutoApplyCurrency | null = null;
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const body = (await request.json()) as { currency?: unknown };
      if (isAutoApplyCurrency(body.currency)) bodyCurrency = body.currency;
    } catch {
      return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    }
  }

  const currency = bodyCurrency ?? detectAutoApplyCurrency(request);
  const productId = autoApplyProductId(currency);
  if (!productId) {
    return NextResponse.json(
      {
        error:
          "Credit checkout is not configured. Set DODO_AUTO_APPLY_PRODUCT_ID_USD and DODO_AUTO_APPLY_PRODUCT_ID_INR (or DODO_AUTO_APPLY_PRODUCT_ID).",
      },
      { status: 503 }
    );
  }

  const base = process.env.NEXTAUTH_URL;
  if (!base) {
    return NextResponse.json({ error: "App URL is not configured." }, { status: 503 });
  }

  try {
    const client = dodoClient();
    const session = await client.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      billing_currency: currency,
      customer: { email: user.email },
      metadata: {
        [AUTO_APPLY_METADATA_KIND_KEY]: AUTO_APPLY_CHECKOUT_KIND,
        [AUTO_APPLY_METADATA_USER_KEY]: user.userId,
        email: user.email,
      },
      return_url: `${base}${RETURN_PATH}`,
      cancel_url: `${base}${RETURN_PATH}`,
    });

    if (!session.checkout_url) {
      return NextResponse.json({ error: "Could not open checkout." }, { status: 502 });
    }

    return NextResponse.json({ url: session.checkout_url, currency });
  } catch (err) {
    return NextResponse.json({ error: formatDodoCheckoutError(err) }, { status: 502 });
  }
}

/** After checkout: confirm with Dodo and grant credits when paid (webhook is still source of truth). */
export async function GET(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!isDodoPaymentsConfigured()) {
    return NextResponse.json({ error: "Checkout not configured." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const paymentId = searchParams.get("payment_id")?.trim() ?? "";
  const sessionId =
    searchParams.get("session_id")?.trim() ??
    searchParams.get("credits_session")?.trim() ??
    "";

  let paid = false;

  try {
    const client = dodoClient();

    if (paymentId) {
      const payment = await client.payments.retrieve(paymentId);
      const meta = (payment.metadata ?? {}) as Record<string, unknown>;
      if (!isAutoApplyPaymentMetadata(meta) || readMetadata(meta).userId !== user.userId) {
        return NextResponse.json({ error: "Payment not found." }, { status: 404 });
      }
      if (payment.status === "succeeded" && payment.checkout_session_id) {
        await fulfillAutoApplyCheckout({
          userId: user.userId,
          checkoutSessionId: payment.checkout_session_id,
          paymentId: payment.payment_id,
          amountMinor: payment.total_amount,
          currency: payment.currency,
        });
        paid = true;
      }
    } else if (sessionId) {
      const session = await client.checkoutSessions.retrieve(sessionId);
      if (!session.payment_id) {
        return NextResponse.json({ paid: false, credits: await getAutoApplyCredits(user.userId) });
      }
      const payment = await client.payments.retrieve(session.payment_id);
      const meta = (payment.metadata ?? {}) as Record<string, unknown>;
      if (!isAutoApplyPaymentMetadata(meta) || readMetadata(meta).userId !== user.userId) {
        return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
      }
      if (payment.status === "succeeded" && payment.checkout_session_id) {
        await fulfillAutoApplyCheckout({
          userId: user.userId,
          checkoutSessionId: payment.checkout_session_id,
          paymentId: payment.payment_id,
          amountMinor: payment.total_amount,
          currency: payment.currency,
        });
        paid = true;
      }
    } else {
      return NextResponse.json({ error: "Missing payment or session id." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Could not confirm the payment." }, { status: 502 });
  }

  return NextResponse.json({ paid, credits: await getAutoApplyCredits(user.userId) });
}