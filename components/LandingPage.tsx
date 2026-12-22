"use client";

import Link from "next/link";
import { useState } from "react";
import { LandingBrowseHero } from "@/components/LandingBrowseHero";
import { LandingFestiveOfferBanner } from "@/components/LandingFestiveOfferBanner";
import { LandingInternshipBoard } from "@/components/LandingInternshipBoard";
import { SiteNavMarketing } from "@/components/SiteNav";
import { MarketingFaqJsonLd } from "@/components/seo/MarketingFaqJsonLd";
import { useInternshipPreview } from "@/hooks/useInternships";
import { MARKETING_FAQ_ITEMS } from "@/lib/marketingFaq";
import { AUTO_APPLY_PACK_CREDITS } from "@/lib/autoApplyPack";
import type { WorkTypeFilter } from "@/lib/findJobsFilters";

const PREVIEW_LIMIT = 50;

export function LandingPage() {
  const { jobs, stats, loading } = useInternshipPreview(PREVIEW_LIMIT, "updated-asc");
  const total = stats?.totalActive ?? 0;
  const [browseFilters, setBrowseFilters] = useState<{
    search: string;
    location: string;
    workType: WorkTypeFilter;
  }>({ search: "", location: "", workType: "all" });

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteNavMarketing />
      <LandingFestiveOfferBanner />
      <main id="main-content">
        <LandingBrowseHero totalActive={total} onSearch={setBrowseFilters} />

        <LandingInternshipBoard
          jobs={jobs}
          stats={stats}
          loading={loading}
          browseFilters={browseFilters}
        />

        <section className="border-t border-slate-200 bg-slate-50 py-10" aria-labelledby="pricing-heading">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 id="pricing-heading" className="text-lg font-bold text-slate-900">
              Free to search and track applications
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              New accounts get {AUTO_APPLY_PACK_CREDITS} free Auto Applies (limited-time festive
              offer). Extra packs are {AUTO_APPLY_PACK_CREDITS} for $1.{" "}
              <Link href="/pricing" className="font-semibold text-blue-600 hover:underline">
                See pricing
              </Link>
            </p>
          </div>
        </section>

        <section id="faq" className="border-t border-slate-200 bg-white py-12" aria-labelledby="faq-heading">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 id="faq-heading" className="text-lg font-bold text-slate-900">
              Common questions
            </h2>
            <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              {MARKETING_FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="text-slate-400 transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="pb-2 pt-1 text-sm leading-relaxed text-slate-600">{item.a}</p>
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