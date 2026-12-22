import Link from "next/link";
import { LoginLink } from "@/components/LoginLink";
import { NEW_USER_WELCOME_AUTO_APPLY_CREDITS } from "@/lib/autoApplyPack";

export function LandingFestiveOfferBanner() {
  return (
    <aside
      className="border-b border-emerald-200/80 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white"
      aria-label="Sign-up offer"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row sm:px-6">
        <p className="text-center text-sm sm:text-left">
          <span className="mr-1.5" aria-hidden>
            🎁
          </span>
          <span className="font-bold">Festive offer:</span>{" "}
          <span className="font-semibold">
            {NEW_USER_WELCOME_AUTO_APPLY_CREDITS} free Auto Applies
          </span>{" "}
          when you create an account — no card required.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <LoginLink
            label="Claim free applies"
            callbackUrl="/find-internships"
            className="rounded-full bg-white px-4 py-2 text-xs font-bold text-emerald-800 shadow-sm transition-colors hover:bg-emerald-50"
          />
          <Link
            href="/pricing"
            className="rounded-full px-3 py-2 text-xs font-semibold text-white/90 underline-offset-2 hover:text-white hover:underline"
          >
            Details
          </Link>
        </div>
      </div>
    </aside>
  );
}