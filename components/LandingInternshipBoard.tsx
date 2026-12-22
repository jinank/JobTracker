"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { JobListing } from "@/types/jobListing";
import type { InternshipStats } from "@/hooks/useInternships";
import type { WorkTypeFilter } from "@/lib/findJobsFilters";
import { LandingBrowseJobRow } from "@/components/LandingBrowseJobRow";
import { LandingBrowseDirectory } from "@/components/LandingBrowseDirectory";
import { LoginLink } from "@/components/LoginLink";

const INITIAL_ROWS = 15;
const RESUME_CTA_AFTER_INDEX = 2;

type BrowseFilters = {
  search: string;
  location: string;
  workType: WorkTypeFilter;
};

type Props = {
  jobs: JobListing[];
  stats: InternshipStats | null;
  loading: boolean;
  browseFilters?: BrowseFilters;
};

function matchesBrowseFilters(job: JobListing, filters: BrowseFilters): boolean {
  const q = filters.search.trim().toLowerCase();
  const loc = filters.location.trim().toLowerCase();
  if (filters.workType !== "all" && job.workType !== filters.workType) return false;
  if (loc && !job.location.toLowerCase().includes(loc)) return false;
  if (!q) return true;
  const blob = `${job.company} ${job.title} ${job.location} ${job.roleCategory}`.toLowerCase();
  return blob.includes(q);
}

export function LandingInternshipBoard({
  jobs,
  stats,
  loading,
  browseFilters = { search: "", location: "", workType: "all" },
}: Props) {
  const [showAll, setShowAll] = useState(false);

  const filteredJobs = useMemo(
    () => jobs.filter((job) => matchesBrowseFilters(job, browseFilters)),
    [jobs, browseFilters]
  );
  const visibleJobs = showAll ? filteredJobs : filteredJobs.slice(0, INITIAL_ROWS);
  const total = stats?.totalActive ?? 0;
  const canShowMore = filteredJobs.length > INITIAL_ROWS;

  return (
    <>
      <section
        id="latest-internships"
        className="bg-white pb-4 pt-6 sm:pt-8"
        aria-labelledby="latest-internships-heading"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
            <h2 id="latest-internships-heading" className="text-lg font-bold text-slate-900">
              Recently posted internships
            </h2>
            <Link
              href="/find-internships"
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              {total > 0 ? `Browse all ${total.toLocaleString()}` : "Full search"}
            </Link>
          </div>

          {loading && jobs.length === 0 ? (
            <div className="space-y-4 py-6" aria-label="Loading internships">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No matches in this preview. Try{" "}
              <Link href="/find-internships" className="font-semibold text-blue-600 hover:underline">
                full search
              </Link>{" "}
              for every listing.
            </p>
          ) : (
            <div>
              {visibleJobs.map((job, index) => (
                <div key={job.id}>
                  <LandingBrowseJobRow job={job} />
                  {index === RESUME_CTA_AFTER_INDEX ? (
                    <aside className="my-4 rounded-lg border border-amber-100 bg-amber-50/90 px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
                      <p className="text-sm text-amber-950">
                        <span className="font-semibold">See which roles fit you.</span> Upload your
                        resume, match internships, and use Auto Apply on supported listings.
                      </p>
                      <LoginLink
                        label="Check your resume"
                        callbackUrl="/find-internships"
                        className="mt-3 inline-flex shrink-0 rounded-lg bg-[#F58220] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#e07518] sm:mt-0"
                      />
                    </aside>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {filteredJobs.length > 0 ? (
            <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-100 pt-6">
              {!showAll && canShowMore ? (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="w-full max-w-xs rounded-full border-2 border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 sm:w-auto"
                >
                  View more
                </button>
              ) : null}
              <Link
                href="/find-internships"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Open full search with filters →
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <LandingBrowseDirectory />
    </>
  );
}