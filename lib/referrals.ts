import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { supabase } from "@/lib/supabase";
import { grantAutoApplyReferral } from "@/lib/autoApplyCredits";
import {
  REFERRAL_AUTO_APPLY_CREDITS,
  REFERRAL_COOKIE_NAME,
} from "@/lib/autoApplyPack";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const NEW_ACCOUNT_CLAIM_MS = 48 * 60 * 60 * 1000;

export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z0-9]{6,16}$/.test(code)) return null;
  return code;
}

function randomReferralCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function isMissingReferralSchema(message: string): boolean {
  return /referral_code|referred_by|auto_apply_referrals/i.test(message);
}

/** Assigns a unique share code if this user does not have one yet. */
export async function ensureUserReferralCode(userId: string): Promise<string> {
  const { data: existing, error: readError } = await supabase
    .from("users")
    .select("referral_code")
    .eq("id", userId)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  const current = normalizeReferralCode(existing?.referral_code);
  if (current) return current;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomReferralCode();
    const { data, error } = await supabase
      .from("users")
      .update({ referral_code: code })
      .eq("id", userId)
      .is("referral_code", null)
      .select("referral_code")
      .maybeSingle();
    if (!error && data?.referral_code) {
      return String(data.referral_code);
    }
    if (error && isMissingReferralSchema(error.message)) {
      throw new Error(error.message);
    }
    const { data: again } = await supabase
      .from("users")
      .select("referral_code")
      .eq("id", userId)
      .maybeSingle();
    const assigned = normalizeReferralCode(again?.referral_code);
    if (assigned) return assigned;
  }

  throw new Error("Could not create a referral code.");
}

export type ReferralStats = {
  code: string;
  referredCount: number;
  creditsEarned: number;
  creditsPerReferral: number;
};

export async function getReferralStats(userId: string): Promise<ReferralStats> {
  const code = await ensureUserReferralCode(userId);
  const { data, error } = await supabase
    .from("auto_apply_referrals")
    .select("credits_granted")
    .eq("referrer_id", userId);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const creditsEarned = rows.reduce(
    (sum, row) => sum + Number(row.credits_granted ?? 0),
    0
  );
  return {
    code,
    referredCount: rows.length,
    creditsEarned,
    creditsPerReferral: REFERRAL_AUTO_APPLY_CREDITS,
  };
}

export type ReferralClaimResult =
  | { status: "claimed"; creditsGranted: number }
  | { status: "already" }
  | { status: "skipped"; reason: string };

async function grantIfNeeded(referrerId: string, referredUserId: string): Promise<void> {
  await grantAutoApplyReferral(referrerId, referredUserId);
}

/**
 * Attributes a brand-new account to the referrer stored in the cookie or body.
 * Existing accounts, self-referrals, and repeat claims are ignored.
 */
export async function claimReferralForUser(
  userId: string,
  rawCode?: string | null
): Promise<ReferralClaimResult> {
  const cookieCode = normalizeReferralCode(cookies().get(REFERRAL_COOKIE_NAME)?.value);
  const code = normalizeReferralCode(rawCode) ?? cookieCode;
  if (!code) return { status: "skipped", reason: "no_code" };

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id, email, created_at, login_count, referred_by, referral_code")
    .eq("id", userId)
    .maybeSingle();
  if (userError) throw new Error(userError.message);
  if (!user?.id) return { status: "skipped", reason: "no_user" };

  if (user.referred_by) {
    await grantIfNeeded(String(user.referred_by), userId);
    return { status: "already" };
  }

  const loginCount = Number(user.login_count ?? 0);
  const createdAt = user.created_at ? Date.parse(String(user.created_at)) : NaN;
  const createdRecently =
    Number.isFinite(createdAt) && Date.now() - createdAt <= NEW_ACCOUNT_CLAIM_MS;
  const isNewAccount = createdRecently || (!Number.isFinite(createdAt) && loginCount <= 1);
  if (!isNewAccount) return { status: "skipped", reason: "existing_account" };

  const { data: referrer, error: referrerError } = await supabase
    .from("users")
    .select("id, email, referral_code")
    .eq("referral_code", code)
    .maybeSingle();
  if (referrerError) throw new Error(referrerError.message);
  if (!referrer?.id) return { status: "skipped", reason: "unknown_code" };
  if (referrer.id === userId) return { status: "skipped", reason: "self" };
  if (
    typeof user.email === "string" &&
    typeof referrer.email === "string" &&
    user.email.trim().toLowerCase() === referrer.email.trim().toLowerCase()
  ) {
    return { status: "skipped", reason: "self" };
  }

  const { data: attributed, error: attributeError } = await supabase
    .from("users")
    .update({ referred_by: referrer.id })
    .eq("id", userId)
    .is("referred_by", null)
    .select("id")
    .maybeSingle();
  if (attributeError) throw new Error(attributeError.message);

  if (!attributed?.id) {
    const { data: again } = await supabase
      .from("users")
      .select("referred_by")
      .eq("id", userId)
      .maybeSingle();
    if (again?.referred_by) {
      await grantIfNeeded(String(again.referred_by), userId);
      return { status: "already" };
    }
    return { status: "skipped", reason: "race" };
  }

  const { error: insertError } = await supabase.from("auto_apply_referrals").insert({
    referrer_id: referrer.id,
    referred_user_id: userId,
    credits_granted: REFERRAL_AUTO_APPLY_CREDITS,
  });
  if (insertError && !/duplicate|unique/i.test(insertError.message)) {
    throw new Error(insertError.message);
  }

  await grantIfNeeded(referrer.id, userId);
  return { status: "claimed", creditsGranted: REFERRAL_AUTO_APPLY_CREDITS };
}

export function referralCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: process.env.NODE_ENV === "production",
  };
}
