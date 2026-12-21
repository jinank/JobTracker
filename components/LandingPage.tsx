"use client";

import Link from "next/link";
import { LoginLink } from "@/components/LoginLink";
import { LandingInternshipBoard } from "@/components/LandingInternshipBoard";
import { SiteNavMarketing } from "@/components/SiteNav";
import { MarketingFaqJsonLd } from "@/components/seo/MarketingFaqJsonLd";
import { useInternshipPreview } from "@/hooks/useInternships";
import { MARKETING_FAQ_ITEMS } from "@/lib/marketingFaq";
import { PRICING_PLANS } from "@/lib/pricingPlans";

const PREVIEW_LIMIT = 50;

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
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

/** Colourful floating shapes behind the hero. Decorative only. */
function HeroStickers() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="landing-float-slow absolute -left-20 -top-10 h-72 w-72 rounded-full bg-fuchsia-300/40 blur-3xl" />
      <div className="landing-float absolute -right-16 top-10 h-72 w-72 rounded-full bg-amber-300/40 blur-3xl" />
      <div className="landing-float-delay absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-sky-300/40 blur-3xl" />

      {/* Star */}
      <svg className="home-spin absolute left-[8%] top-[18%] h-10 w-10 text-amber-400 sm:h-14 sm:w-14" viewBox="0 0 48 48" fill="currentColor">
        <path d="M24 2l5.5 14.5L44 22l-14.5 5.5L24 42l-5.5-14.5L4 22l14.5-5.5z" />
      </svg>
      {/* Rocket */}
      <svg className="home-bob absolute right-[9%] top-[14%] h-14 w-14 sm:h-20 sm:w-20" viewBox="0 0 64 64" fill="none">
        <path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#6B46FE" />
        <circle cx="32" cy="22" r="6" fill="#fff" />
        <circle cx="32" cy="22" r="3" fill="#38BDF8" />
        <path d="M20 30l-9 10 11-2zM44 30l9 10-11-2z" fill="#F43F5E" />
        <path d="M26 40h12l-6 18z" fill="#FBBF24" />
      </svg>
      {/* Squiggle */}
      <svg className="home-wiggle absolute bottom-[16%] left-[6%] hidden h-8 w-28 text-emerald-400 sm:block" viewBox="0 0 120 24" fill="none">
        <path d="M4 14c12-12 24-12 36 0s24 12 36 0 24-12 40 0" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      </svg>
      {/* Ring and dot */}
      <span className="home-bob-delay absolute bottom-[20%] right-[12%] hidden h-12 w-12 rounded-full border-[6px] border-rose-400 sm:block" />
      <span className="home-bob absolute left-[22%] top-[10%] hidden h-4 w-4 rounded-full bg-sky-400 sm:block" />
      <span className="home-bob-delay absolute right-[26%] top-[8%] hidden h-5 w-5 rotate-12 rounded-md bg-emerald-400 sm:block" />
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
      <main id="main-content">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section
          id="hero"
          className="landing-section relative overflow-hidden pb-10 pt-14 sm:pb-14 sm:pt-20"
          aria-labelledby="hero-heading"
        >
          <HeroStickers />
          <div className="landing-hero-stagger relative mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h1
              id="hero-heading"
              className="font-display text-[clamp(2.25rem,7vw,4.25rem)] font-semibold leading-[1.05] tracking-tight text-slate-900"
            >
              Land your <span className="home-gradient-text">Summer 2027</span> internship
            </h1>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm font-bold">
              <span className="rounded-full bg-emerald-100 px-4 py-2 text-emerald-800">
                {total > 0 ? `${total.toLocaleString()} open roles` : "Open roles"}
              </span>
              <span className="rounded-full bg-amber-100 px-4 py-2 text-amber-900">
                {companies > 0 ? `${companies.toLocaleString()} companies` : "Top companies"}
              </span>
              <span className="rounded-full bg-sky-100 px-4 py-2 text-sky-800">Updated daily</span>
            </div>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="#latest-internships"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-scale-purple px-8 py-4 text-base font-bold text-white shadow-lg shadow-scale-purple/30 transition-all hover:-translate-y-0.5 hover:bg-scale-purple-dark active:translate-y-0 sm:w-auto"
              >
                Browse internships
                <span className="home-nudge" aria-hidden>↓</span>
              </Link>
              <LoginLink
                callbackUrl="/pricing"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-slate-200 bg-white px-8 py-4 text-base font-bold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-scale-purple/40 active:translate-y-0 sm:w-auto"
              >
                <GoogleIcon />
                Sign up free
              </LoginLink>
            </div>
          </div>
        </section>

        <LandingInternshipBoard jobs={jobs} stats={stats} loading={loading} />

        {/* ── Pricing strip ──────────────────────────────────── */}
        <section id="pricing" className="landing-section pb-14" aria-labelledby="pricing-heading">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="pricing-heading" className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
                Plans
              </h2>
              <Link href="/pricing" className="text-sm font-bold text-scale-purple hover:text-scale-purple-dark">
                Compare plans <span aria-hidden>→</span>
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {PRICING_PLANS.map((plan) => (
                <Link
                  key={plan.id}
                  href={plan.href ?? "/pricing"}
                  className={`home-card flex items-center justify-between gap-3 rounded-3xl bg-white p-5 ${
                    plan.highlight ? "border-2 border-scale-purple" : "border border-slate-200/80"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{plan.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{plan.note}</p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="font-display text-2xl font-semibold text-scale-purple">{plan.price}</span>
                    <span className="block text-[11px] font-medium text-slate-500">{plan.cadence}</span>
                  </p>
                </Link>
              ))}
            </div>
            <p className="mt-4 inline-flex rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-900">
              Auto Apply: 10 applications for $1
            </p>
          </div>
        </section>

        {/* ── FAQ (collapsed) ────────────────────────────────── */}
        <section id="faq" className="landing-section pb-20" aria-labelledby="faq-heading">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 id="faq-heading" className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
              Questions
            </h2>
            <div className="mt-5 space-y-2">
              {MARKETING_FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group rounded-2xl border border-slate-200/80 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-scale-lavender text-lg leading-none text-scale-purple transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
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
