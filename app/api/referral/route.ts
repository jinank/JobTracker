import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";
import { getReferralStats } from "@/lib/referrals";
import { REFERRAL_QUERY_PARAM } from "@/lib/autoApplyPack";

export const runtime = "nodejs";

export async function GET() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  try {
    const stats = await getReferralStats(user.userId);
    return NextResponse.json({
      ...stats,
      sharePath: `/?${REFERRAL_QUERY_PARAM}=${encodeURIComponent(stats.code)}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not load referral link.";
    console.error("[referral]", message);
    return NextResponse.json(
      { error: "Referral links are not ready yet." },
      { status: 503 }
    );
  }
}
