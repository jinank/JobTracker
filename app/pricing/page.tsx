"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { SiteNavMarketing } from "@/components/SiteNav";
import { LoginLink } from "@/components/LoginLink";
import { ReferralCard } from "@/components/ReferralCard";
import { AUTO_APPLY_PACK_CREDITS, REFERRAL_AUTO_APPLY_CREDITS } from "@/lib/autoApplyPack";
import {
  autoApplyPackLabel,
  type AutoApplyCurrency,
  AUTO_APPLY_CURRENCIES,
} from "@/lib/payments/autoApplyCurrency";

export default function PricingPage() {
  const { data: session } = useSession();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrency] = useState<AutoApplyCurrency>("USD");

  const buyCredits = async () => {
    setBuying(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/auto-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency }),
      });
      const data = await res.json();
      if (res.ok && typeof data.url === "string") {
        window.location.href = data.url;
        return;
      }
      setError(typeof data.error === "string" ? data.error : "Could not start checkout.");
    } catch {
      setError("Could not start checkout.");
    }
    setBuying(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteNavMarketing />

      <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-scale-purple">Pricing</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Free to search and track
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Internship listings, application tracking, mock interviews, and mentor search are free
            with an account. Auto Apply is optional: {AUTO_APPLY_PACK_CREDITS} applications for $1.
            Refer a friend and get {REFERRAL_AUTO_APPLY_CREDITS} free applications when they join.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">Auto Apply</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900">
            {AUTO_APPLY_PACK_CREDITS} applications for $1
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Save your resume and apply profile, then click Auto Apply on a supported listing. A
            credit is returned if an application does not go through. You can always apply on the
            company site instead.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Pay in</span>
            {AUTO_APPLY_CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  currency === c
                    ? "border-scale-purple bg-violet-50 text-scale-purple"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {session ? (
              <button
                type="button"
                onClick={() => void buyCredits()}
                disabled={buying}
                className="inline-flex items-center justify-center rounded-xl bg-scale-purple px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-scale-purple-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {buying ? "Opening checkout…" : autoApplyPackLabel(currency)}
              </button>
            ) : (
              <LoginLink
                callbackUrl="/pricing"
                className="inline-flex items-center justify-center rounded-xl bg-scale-purple px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-scale-purple-dark"
              >
                Sign in to buy credits
              </LoginLink>
            )}
            <Link
              href="/find-internships"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-scale-purple/40"
            >
              Browse internships
            </Link>
          </div>
        </div>

        <div className="mt-6">
          {session ? (
            <ReferralCard />
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-scale-purple">
                Refer a friend
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900">
                Get {REFERRAL_AUTO_APPLY_CREDITS} free applications
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sign in, copy your referral link, and share it with a friend. When they create an
                account, you get {REFERRAL_AUTO_APPLY_CREDITS} Auto Applies.
              </p>
              <LoginLink
                callbackUrl="/pricing"
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Sign in to get your link
              </LoginLink>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
