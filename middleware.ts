import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { CANONICAL_SITE_HOST } from "@/lib/site";
import {
  REFERRAL_COOKIE_NAME,
  REFERRAL_QUERY_PARAM,
} from "@/lib/autoApplyPack";

const APEX_HOST = "summer2027internships.com";
const REFERRAL_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function attachReferralCookie(request: NextRequest, response: NextResponse) {
  const code = request.nextUrl.searchParams
    .get(REFERRAL_QUERY_PARAM)
    ?.trim()
    .toUpperCase();
  if (code && /^[A-Z0-9]{6,16}$/.test(code)) {
    response.cookies.set(REFERRAL_COOKIE_NAME, code, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: REFERRAL_COOKIE_MAX_AGE,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (!host || host === CANONICAL_SITE_HOST) {
    return attachReferralCookie(request, NextResponse.next());
  }

  if (host === APEX_HOST) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.host = CANONICAL_SITE_HOST;
    return attachReferralCookie(request, NextResponse.redirect(url, 308));
  }

  return attachReferralCookie(request, NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
