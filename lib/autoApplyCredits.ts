import { supabase } from "@/lib/supabase";
import {
  NEW_USER_WELCOME_AUTO_APPLY_CREDITS,
  REFERRAL_AUTO_APPLY_CREDITS,
} from "@/lib/autoApplyPack";

type AdjustReason = "purchase" | "spend" | "refund" | "grant";

/** New balance, or a negative code: -1 not enough, -2 already recorded, -3 no such user. */
async function adjust(
  userId: string,
  delta: number,
  reason: AdjustReason,
  ref: string
): Promise<number> {
  const { data, error } = await supabase.rpc("auto_apply_adjust_credits", {
    p_user_id: userId,
    p_delta: delta,
    p_reason: reason,
    p_ref: ref,
  });
  if (error) throw new Error(error.message);
  return Number(data);
}

export async function getAutoApplyCredits(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("users")
    .select("auto_apply_credits")
    .eq("id", userId)
    .single();
  if (error) throw new Error(error.message);
  return Number(data?.auto_apply_credits ?? 0);
}

/** Takes one credit for an apply attempt. False when the balance is empty. */
export async function spendAutoApplyCredit(userId: string, attemptId: string): Promise<boolean> {
  const result = await adjust(userId, -1, "spend", attemptId);
  if (result === -3) throw new Error("User not found.");
  // -2: this attempt already paid, so it may proceed.
  return result !== -1;
}

/** Gives the attempt's credit back. Safe to call more than once. */
export async function refundAutoApplyCredit(userId: string, attemptId: string): Promise<void> {
  await adjust(userId, 1, "refund", attemptId);
}

/** Adds a paid pack once per checkout session. True when this call added it. */
export async function grantAutoApplyPurchase(
  userId: string,
  checkoutSessionId: string,
  credits: number
): Promise<boolean> {
  const result = await adjust(userId, credits, "purchase", checkoutSessionId);
  if (result === -3) throw new Error("User not found.");
  return result >= 0;
}

function welcomeGrantRef(userId: string): string {
  return `welcome:${userId}`;
}

/** One-time welcome grant for a new account. False if already granted (-2). */
export async function grantAutoApplyWelcome(userId: string): Promise<boolean> {
  const result = await adjust(
    userId,
    NEW_USER_WELCOME_AUTO_APPLY_CREDITS,
    "grant",
    welcomeGrantRef(userId)
  );
  if (result === -3) throw new Error("User not found.");
  return result >= 0;
}

function referralGrantRef(referredUserId: string): string {
  return `referral:${referredUserId}`;
}

/** One-time referral grant to the referrer. False if already granted (-2). */
export async function grantAutoApplyReferral(
  referrerId: string,
  referredUserId: string
): Promise<boolean> {
  const result = await adjust(
    referrerId,
    REFERRAL_AUTO_APPLY_CREDITS,
    "grant",
    referralGrantRef(referredUserId)
  );
  if (result === -3) throw new Error("User not found.");
  return result >= 0;
}
