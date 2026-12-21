import { grantAutoApplyPurchase } from "@/lib/autoApplyCredits";
import { AUTO_APPLY_CHECKOUT_KIND, AUTO_APPLY_PACK_CREDITS } from "@/lib/autoApplyPack";
import { supabase } from "@/lib/supabase";

export const AUTO_APPLY_METADATA_KIND_KEY = "kind";
export const AUTO_APPLY_METADATA_USER_KEY = "userId";

export function isAutoApplyPaymentMetadata(
  metadata: Record<string, unknown> | null | undefined
): boolean {
  return metadata?.[AUTO_APPLY_METADATA_KIND_KEY] === AUTO_APPLY_CHECKOUT_KIND;
}

export type FulfillAutoApplyInput = {
  userId: string;
  /** Ledger idempotency key — Dodo checkout session id. */
  checkoutSessionId: string;
  paymentId: string | null;
  amountMinor: number;
  currency: string;
};

/**
 * Grants the pack once per checkout session. Webhook and return URL both call this;
 * only the first call adds credits.
 */
export async function fulfillAutoApplyCheckout(
  input: FulfillAutoApplyInput
): Promise<{ granted: boolean }> {
  const granted = await grantAutoApplyPurchase(
    input.userId,
    input.checkoutSessionId,
    AUTO_APPLY_PACK_CREDITS
  );
  if (granted) {
    await supabase.from("payments").insert({
      user_id: input.userId,
      stripe_session_id: input.checkoutSessionId,
      stripe_payment_intent: input.paymentId,
      amount_cents: input.amountMinor,
      currency: input.currency.toLowerCase(),
      status: "completed",
    });
  }
  return { granted };
}