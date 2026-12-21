import type Stripe from "stripe";
import { grantAutoApplyPurchase } from "@/lib/autoApplyCredits";
import { AUTO_APPLY_CHECKOUT_KIND, AUTO_APPLY_PACK_CREDITS } from "@/lib/autoApplyPack";
import { supabase } from "@/lib/supabase";

export function isAutoApplyCheckout(session: Stripe.Checkout.Session): boolean {
  return session.mode === "payment" && session.metadata?.kind === AUTO_APPLY_CHECKOUT_KIND;
}

/**
 * Adds the pack's credits for a paid checkout session, once. Both the Stripe webhook and the
 * return from checkout call this, and only the first one adds anything.
 */
export async function fulfillAutoApplyCheckout(
  session: Stripe.Checkout.Session
): Promise<{ granted: boolean; userId: string | null }> {
  const userId = session.metadata?.userId ?? null;
  if (!isAutoApplyCheckout(session) || !userId || session.payment_status !== "paid") {
    return { granted: false, userId };
  }

  const granted = await grantAutoApplyPurchase(userId, session.id, AUTO_APPLY_PACK_CREDITS);
  if (granted) {
    await supabase.from("payments").insert({
      user_id: userId,
      stripe_session_id: session.id,
      stripe_payment_intent:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      amount_cents: session.amount_total ?? 0,
      currency: session.currency ?? "usd",
      status: "completed",
    });
  }
  return { granted, userId };
}
