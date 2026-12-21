"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { SiteNavMarketing } from "@/components/SiteNav";
import { LoginLink } from "@/components/LoginLink";
import {
  AUTO_APPLY_PACK_CREDITS,
  AUTO_APPLY_PACK_LABEL,
} from "@/lib/autoApplyPack";

export default function PricingPage() {
  const { data: session } = useSession();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buyCredits = async () => {
    setBuying(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/auto-apply", { method: "POST" });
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
          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {session ? (
              <button
                type="button"
                onClick={() => void buyCredits()}
                disabled={buying}
                className="inline-flex items-center justify-center rounded-xl bg-scale-purple px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-scale-purple-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {buying ? "Opening checkout…" : AUTO_APPLY_PACK_LABEL}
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
      </main>
    </div>
  );
}
