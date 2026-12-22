"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { JobListing } from "@/types/jobListing";
import type { InternshipStats } from "@/hooks/useInternships";
import { InternshipTable } from "@/components/InternshipTable";

const INITIAL_ROWS = 20;
const ALL = "All";

type Props = {
  jobs: JobListing[];
  stats: InternshipStats | null;
  loading: boolean;
};

export function LandingInternshipBoard({ jobs, stats, loading }: Props) {
  const [category, setCategory] = useState(ALL);
  const [showAll, setShowAll] = useState(false);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      if (job.roleCategory) counts.set(job.roleCategory, (counts.get(job.roleCategory) ?? 0) + 1);
    }
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
    return [ALL, ...top];
  }, [jobs]);

  const filteredJobs = useMemo(
    () => (category === ALL ? jobs : jobs.filter((job) => job.roleCategory === category)),
    [jobs, category]
  );
  const visibleJobs = showAll ? filteredJobs : filteredJobs.slice(0, INITIAL_ROWS);
  const total = stats?.totalActive ?? 0;
  const canShowMore = filteredJobs.length > INITIAL_ROWS;

  return (
    <section
      id="latest-internships"
      className="landing-section pb-16 pt-6 sm:pb-20 sm:pt-8"
      aria-labelledby="latest-internships-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Live board</p>
            <h2
              id="latest-internships-heading"
              className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl"
            >
              Fresh Summer 2027 internships
            </h2>
          </div>
          <Link
            href="/find-internships"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-scale-purple hover:text-scale-purple-dark"
          >
            {total > 0 ? `See all ${total.toLocaleString()}` : "See all internships"}
            <span aria-hidden>→</span>
          </Link>
        </div>

        {categories.length > 2 ? (
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by role">
            {categories.map((name) => {
              const active = name === category;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setCategory(name);
                    setShowAll(false);
                  }}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                    active
                      ? "bg-scale-purple text-white shadow-[0_10px_24px_-12px_rgba(107,70,254,0.7)]"
                      : "border border-slate-200/80 bg-white/90 text-slate-600 hover:-translate-y-0.5 hover:border-scale-purple/30 hover:text-scale-purple"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        ) : null}

        {loading && jobs.length === 0 ? (
          <div
            className="mt-8 h-64 animate-pulse rounded-[1.5rem] bg-white/70"
            aria-label="Loading internships"
          />
        ) : filteredJobs.length === 0 ? (
          <p className="mt-8 rounded-[1.5rem] border border-dashed border-slate-200 bg-white/80 py-12 text-center text-sm text-slate-500">
            Internships sync every few hours. Check back soon.
          </p>
        ) : (
          <div className="mt-8">
            <InternshipTable
              jobs={visibleJobs}
              loading={loading}
              recencyField="updated"
              recencyLabel="Added"
              requireSignIn
              emptyMessage="Internships sync every few hours. Check back soon."
            />
          </div>
        )}

        {filteredJobs.length > 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {!showAll && canShowMore ? (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="w-full rounded-full border border-slate-200 bg-white px-7 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-scale-purple/40 hover:text-scale-purple sm:w-auto"
              >
                Show more internships
              </button>
            ) : null}
            <Link
              href="/find-internships"
              className="w-full rounded-full bg-scale-purple px-7 py-3 text-center text-sm font-semibold text-white shadow-[0_14px_32px_-14px_rgba(107,70,254,0.65)] transition-all hover:-translate-y-0.5 hover:bg-scale-purple-dark sm:w-auto"
            >
              Search the full board
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
