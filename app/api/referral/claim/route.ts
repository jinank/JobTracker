import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";
import { claimReferralForUser, referralCookieOptions } from "@/lib/referrals";
import { REFERRAL_COOKIE_NAME } from "@/lib/autoApplyPack";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let bodyCode: string | null = null;
  try {
    const body = (await request.json()) as { code?: unknown };
    if (typeof body?.code === "string") bodyCode = body.code;
  } catch {
    bodyCode = null;
  }

  try {
    const result = await claimReferralForUser(user.userId, bodyCode);
    const response = NextResponse.json(result);
    if (result.status === "claimed" || result.status === "already") {
      response.cookies.set(REFERRAL_COOKIE_NAME, "", referralCookieOptions(0));
    } else if (result.status === "skipped" && result.reason !== "no_code") {
      response.cookies.set(REFERRAL_COOKIE_NAME, "", referralCookieOptions(0));
    }
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not apply referral.";
    console.error("[referral] claim:", message);
    return NextResponse.json(
      { error: "Referral links are not ready yet." },
      { status: 503 }
    );
  }
}
