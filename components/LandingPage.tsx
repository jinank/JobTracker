"use client";

import Link from "next/link";
import { LoginLink } from "@/components/LoginLink";
import { LandingFestiveOfferBanner } from "@/components/LandingFestiveOfferBanner";
import { LandingInternshipBoard } from "@/components/LandingInternshipBoard";
import { SiteNavMarketing } from "@/components/SiteNav";
import { MarketingFaqJsonLd } from "@/components/seo/MarketingFaqJsonLd";
import { useInternshipPreview } from "@/hooks/useInternships";
import { MARKETING_FAQ_ITEMS } from "@/lib/marketingFaq";
import { AUTO_APPLY_PACK_CREDITS, REFERRAL_AUTO_APPLY_CREDITS } from "@/lib/autoApplyPack";

const PREVIEW_LIMIT = 50;

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

/** Soft floating shapes behind the hero. Decorative only. */
function HeroStickers() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="landing-float-slow absolute -left-24 -top-16 h-80 w-80 rounded-full bg-violet-300/25 blur-3xl" />
      <div className="landing-float absolute -right-20 top-8 h-80 w-80 rounded-full bg-amber-200/35 blur-3xl" />
      <div className="landing-float-delay absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-fuchsia-200/20 blur-3xl" />

      <svg className="home-spin absolute left-[7%] top-[20%] h-9 w-9 text-amber-400/90 sm:h-12 sm:w-12" viewBox="0 0 48 48" fill="currentColor">
        <path d="M24 2l5.5 14.5L44 22l-14.5 5.5L24 42l-5.5-14.5L4 22l14.5-5.5z" />
      </svg>
      <svg className="home-bob absolute right-[8%] top-[16%] h-12 w-12 sm:h-16 sm:w-16" viewBox="0 0 64 64" fill="none">
        <path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#6B46FE" />
        <circle cx="32" cy="22" r="6" fill="#fff" />
        <circle cx="32" cy="22" r="3" fill="#38BDF8" />
        <path d="M20 30l-9 10 11-2zM44 30l9 10-11-2z" fill="#F43F5E" />
        <path d="M26 40h12l-6 18z" fill="#FBBF24" />
      </svg>
      <svg className="home-wiggle absolute bottom-[18%] left-[7%] hidden h-7 w-24 text-emerald-400/80 sm:block" viewBox="0 0 120 24" fill="none">
        <path d="M4 14c12-12 24-12 36 0s24 12 36 0 24-12 40 0" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className="home-bob-delay absolute bottom-[22%] right-[11%] hidden h-10 w-10 rounded-full border-[5px] border-rose-300/90 sm:block" />
      <span className="home-bob absolute left-[22%] top-[12%] hidden h-3.5 w-3.5 rounded-full bg-sky-400/90 sm:block" />
      <span className="home-bob-delay absolute right-[26%] top-[10%] hidden h-4 w-4 rotate-12 rounded-md bg-emerald-400/85 sm:block" />
    </div>
  );
}

export function LandingPage() {
  const { jobs, stats, loading } = useInternshipPreview(PREVIEW_LIMIT, "updated-asc");
  const total = stats?.totalActive ?? 0;
  const companies = stats?.companies ?? 0;

  return (
    <div className="home-bg min-h-screen text-slate-900">
      <SiteNavMarketing />
      <LandingFestiveOfferBanner />
      <main id="main-content">
        <section
          id="hero"
          className="landing-section relative overflow-hidden pb-12 pt-16 sm:pb-16 sm:pt-24"
          aria-labelledby="hero-heading"
        >
          <HeroStickers />
          <div className="landing-hero-stagger relative mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="text-sm font-medium text-slate-500">Summer 2027 internships</p>
            <h1
              id="hero-heading"
              className="mt-4 font-display text-[clamp(2.4rem,7vw,4.4rem)] font-semibold leading-[1.04] tracking-tight text-slate-900"
            >
              Land your{" "}
              <span className="home-gradient-text whitespace-nowrap">Summer 2027</span> internship
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Auto Apply to hundreds of internships from company career pages, then track every reply in one place.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-sm font-semibold">
              <span className="rounded-full border border-white/70 bg-white/80 px-4 py-2 text-emerald-800 shadow-sm backdrop-blur-sm">
                {total > 0 ? `${total.toLocaleString()} open roles` : "Open roles"}
              </span>
              <span className="rounded-full border border-white/70 bg-white/80 px-4 py-2 text-amber-900 shadow-sm backdrop-blur-sm">
                {companies > 0 ? `${companies.toLocaleString()} companies` : "Top companies"}
              </span>
              <span className="rounded-full border border-white/70 bg-white/80 px-4 py-2 text-sky-800 shadow-sm backdrop-blur-sm">
                Updated daily
              </span>
            </div>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="#latest-internships"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-scale-purple px-8 py-4 text-base font-semibold text-white shadow-[0_16px_40px_-12px_rgba(107,70,254,0.55)] transition-all hover:-translate-y-0.5 hover:bg-scale-purple-dark active:translate-y-0 sm:w-auto"
              >
                Browse internships
                <span className="home-nudge" aria-hidden>
                  ↓
                </span>
              </Link>
              <LoginLink
                callbackUrl="/tracker"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-8 py-4 text-base font-semibold text-slate-800 shadow-sm backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-scale-purple/30 hover:shadow-md active:translate-y-0 sm:w-auto"
              >
                <GoogleIcon />
                Sign up free
              </LoginLink>
            </div>
          </div>
        </section>

        <LandingInternshipBoard jobs={jobs} stats={stats} loading={loading} />

        <section id="pricing" className="landing-section pb-16" aria-labelledby="pricing-heading">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Link
              href="/pricing"
              className="home-card flex flex-col gap-4 rounded-[1.75rem] border border-white/80 bg-white/90 p-6 shadow-[0_20px_50px_-28px_rgba(15,23,42,0.35)] sm:flex-row sm:items-center sm:justify-between sm:p-8"
            >
              <div>
                <h2 id="pricing-heading" className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  Free to search and track
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  New accounts get {AUTO_APPLY_PACK_CREDITS} free Auto Applies. Refer a friend and get{" "}
                  {REFERRAL_AUTO_APPLY_CREDITS} more when they join. After that, extra packs are{" "}
                  {AUTO_APPLY_PACK_CREDITS} for $1.
                </p>
              </div>
              <span className="inline-flex shrink-0 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">
                See pricing
              </span>
            </Link>
          </div>
        </section>

        <section id="faq" className="landing-section pb-24" aria-labelledby="faq-heading">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 id="faq-heading" className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Questions
            </h2>
            <div className="mt-6 space-y-3">
              {MARKETING_FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-slate-200/70 bg-white/90 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.45)]"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-scale-lavender text-lg leading-none text-scale-purple transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <MarketingFaqJsonLd />
    </div>
  );
}
