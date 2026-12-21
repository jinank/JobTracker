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
      className="landing-section pb-16 pt-10 sm:pb-20 sm:pt-12"
      aria-labelledby="latest-internships-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="latest-internships-heading"
            className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl"
          >
            Fresh Summer 2027 internships
          </h2>
          <Link
            href="/find-internships"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-scale-purple hover:text-scale-purple-dark"
          >
            {total > 0 ? `See all ${total.toLocaleString()}` : "See all internships"}
            <span aria-hidden>→</span>
          </Link>
        </div>

        {categories.length > 2 ? (
          <div
            className="mt-5 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by role"
          >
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
                      ? "bg-scale-purple text-white shadow-md shadow-scale-purple/25"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:-translate-y-0.5 hover:text-scale-purple hover:ring-scale-purple/40"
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
            className="mt-8 h-64 animate-pulse rounded-3xl bg-slate-100"
            aria-label="Loading internships"
          />
        ) : filteredJobs.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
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
                className="w-full rounded-full border-2 border-slate-200 bg-white px-7 py-3 text-sm font-bold text-slate-700 transition-all hover:border-scale-purple/40 hover:text-scale-purple sm:w-auto"
              >
                Show more internships
              </button>
            ) : null}
            <Link
              href="/find-internships"
              className="w-full rounded-full bg-scale-purple px-7 py-3 text-center text-sm font-bold text-white shadow-lg shadow-scale-purple/25 transition-all hover:-translate-y-0.5 hover:bg-scale-purple-dark sm:w-auto"
            >
              Search the full board
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}