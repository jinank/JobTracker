"use client";

import Link from "next/link";
import type { JobListing } from "@/types/jobListing";
import { LoginLink } from "@/components/LoginLink";
import { formatTableLocation } from "@/lib/jobs/formatTableLocation";

function companyInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function recencyLabel(job: JobListing): string {
  const days = job.updatedDaysAgo ?? job.postedDaysAgo;
  if (days <= 1) return "1 day ago";
  if (days <= 7) return `${days} days ago`;
  return `${days} days ago`;
}

function isNew(job: JobListing): boolean {
  const days = job.updatedDaysAgo ?? job.postedDaysAgo;
  return days <= 3;
}

export function LandingBrowseJobRow({ job }: { job: JobListing }) {
  const location = formatTableLocation(job.location);
  const titleLine = `${job.title} — ${location}`;

  return (
    <article className="flex items-start gap-3 border-b border-slate-100 py-4 last:border-b-0 sm:items-center sm:gap-4">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600"
        aria-hidden
      >
        {companyInitials(job.company)}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
          <Link href="/find-internships" className="hover:text-blue-700 hover:underline">
            {titleLine}
          </Link>
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">{job.company}</p>
        {job.roleCategory ? (
          <p className="mt-1 text-xs text-slate-400">{job.roleCategory}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
        {isNew(job) ? (
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
            New
          </span>
        ) : null}
        <span className="text-xs text-slate-400 whitespace-nowrap">{recencyLabel(job)}</span>
        <LoginLink
          label="Sign in to apply"
          callbackUrl="/find-internships"
          className="hidden rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        />
      </div>
    </article>
  );
}