import { NextResponse } from "next/server";
import { fulfillAutoApplyCheckout } from "@/lib/autoApplyCheckout";
import { getAutoApplyCredits } from "@/lib/autoApplyCredits";
import {
  AUTO_APPLY_CHECKOUT_KIND,
  AUTO_APPLY_PACK_CREDITS,
  AUTO_APPLY_PACK_PRICE_CENTS,
} from "@/lib/autoApplyPack";
import { getAppUser } from "@/lib/requirePaid";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

const RETURN_PATH = "/find-internships";

/** Starts a one-time checkout for one pack of Auto Apply credits. */
export async function POST() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: "Buying credits is not available right now." },
      { status: 503 }
    );
  }

  const base = process.env.NEXTAUTH_URL;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: AUTO_APPLY_PACK_PRICE_CENTS,
          product_data: {
            name: `${AUTO_APPLY_PACK_CREDITS} Auto Apply credits`,
            description: "One credit submits one internship application for you.",
          },
        },
      },
    ],
    customer_email: user.email,
    metadata: {
      kind: AUTO_APPLY_CHECKOUT_KIND,
      userId: user.userId,
      email: user.email,
    },
    success_url: `${base}${RETURN_PATH}?credits_session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}${RETURN_PATH}`,
  });

  return NextResponse.json({ url: session.url });
}

/** On return from checkout: confirms the payment with Stripe and adds the credits if it's paid. */
export async function GET(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "Missing checkout session." }, { status: 400 });
  }

  let paid = false;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.userId !== user.userId) {
      return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
    }
    await fulfillAutoApplyCheckout(session);
    paid = session.payment_status === "paid";
  } catch {
    return NextResponse.json({ error: "Could not confirm the payment." }, { status: 502 });
  }

  return NextResponse.json({ paid, credits: await getAutoApplyCredits(user.userId) });
}
