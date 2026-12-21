import { NextResponse } from "next/server";

/** Stripe was removed for new purchases; legacy subscription webhooks are no longer processed. */
export async function POST() {
  return NextResponse.json(
    { error: "Stripe webhooks are disabled. Use POST /api/webhooks/dodo for credit packs." },
    { status: 410 }
  );
}