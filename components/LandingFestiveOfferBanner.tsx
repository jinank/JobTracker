import Link from "next/link";
import { LoginLink } from "@/components/LoginLink";
import {
  NEW_USER_WELCOME_AUTO_APPLY_CREDITS,
  REFERRAL_AUTO_APPLY_CREDITS,
} from "@/lib/autoApplyPack";

export function LandingFestiveOfferBanner() {
  return (
    <aside
      className="border-b border-slate-900/10 bg-slate-950 text-white"
      aria-label="Sign-up offer"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-3.5 sm:flex-row sm:px-6">
        <p className="text-center text-sm sm:text-left">
          <span className="font-semibold text-amber-200">Festive offer.</span>{" "}
          <span className="text-white/90">
            {NEW_USER_WELCOME_AUTO_APPLY_CREDITS} free Auto Applies when you create an account. Refer a friend and get {REFERRAL_AUTO_APPLY_CREDITS} more. No card required.
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <LoginLink
            label="Claim free applies"
            callbackUrl="/find-internships"
            className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-slate-100"
          />
          <Link
            href="/pricing"
            className="rounded-full px-3 py-2 text-xs font-medium text-white/75 underline-offset-2 hover:text-white hover:underline"
          >
            Details
          </Link>
        </div>
      </div>
    </aside>
  );
}
