"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { JobListing } from "@/types/jobListing";
import type { InternshipStats } from "@/hooks/useInternships";
import { formatTableLocation } from "@/lib/jobs/formatTableLocation";
import { groupJobsByCompany, type CompanyJobGroup } from "@/lib/jobs/groupJobsByCompany";
import { InternshipTable } from "@/components/InternshipTable";

const INITIAL_CARDS = 12;
const INITIAL_ROWS = 20;
const ROLES_SHOWN = 2;
const ALL = "All";
type BoardView = "cards" | "table";

/** Avatar and accent colours, picked per company so the board reads as a wall of colour. */
const PALETTE = [
  { avatar: "from-violet-500 to-fuchsia-500", bar: "bg-violet-400", chip: "bg-violet-50 text-violet-700" },
  { avatar: "from-emerald-400 to-teal-500", bar: "bg-emerald-400", chip: "bg-emerald-50 text-emerald-700" },
  { avatar: "from-amber-400 to-orange-500", bar: "bg-amber-400", chip: "bg-amber-50 text-amber-800" },
  { avatar: "from-sky-400 to-indigo-500", bar: "bg-sky-400", chip: "bg-sky-50 text-sky-700" },
  { avatar: "from-rose-400 to-pink-500", bar: "bg-rose-400", chip: "bg-rose-50 text-rose-700" },
  { avatar: "from-lime-400 to-emerald-500", bar: "bg-lime-400", chip: "bg-lime-50 text-lime-800" },
];

function paletteFor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function addedLabel(days: number): string {
  if (days <= 1) return "New today";
  if (days <= 7) return `${days}d ago`;
  return `${days} days ago`;
}

function RoleRow({ job, chip }: { job: JobListing; chip: string }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-800" title={job.title}>
          {job.title}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          <span className={`rounded-full px-2 py-0.5 ${chip}`}>
            {formatTableLocation(job.location)}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
            {job.workType}
          </span>
        </p>
      </div>
      <a
        href={job.applyUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Apply to ${job.title} at ${job.company}`}
        className="shrink-0 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-scale-purple active:translate-y-0"
      >
        Apply
      </a>
    </li>
  );
}

function CompanyCard({ group, index }: { group: CompanyJobGroup; index: number }) {
  const [open, setOpen] = useState(false);
  const colors = paletteFor(group.company);
  const newest = Math.min(...group.jobs.map((job) => job.updatedDaysAgo));
  const isNew = newest <= 1;
  const roles = open ? group.jobs : group.jobs.slice(0, ROLES_SHOWN);
  const hidden = group.jobs.length - ROLES_SHOWN;

  return (
    <article
      className="home-pop home-card relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5"
      style={{ animationDelay: `${Math.min(index, 11) * 50}ms` }}
    >
      <span className={`absolute inset-x-0 top-0 h-1.5 ${colors.bar}`} aria-hidden />
      <header className="flex items-center gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${colors.avatar} font-display text-base font-semibold text-white shadow-sm`}
          aria-hidden
        >
          {initials(group.company)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-lg font-semibold text-slate-900">
            {group.company}
          </h3>
          <p className="text-xs font-medium text-slate-500">
            {group.jobs.length === 1 ? "1 open role" : `${group.jobs.length} open roles`}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            isNew ? "home-pulse bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
          }`}
        >
          {addedLabel(newest)}
        </span>
      </header>

      <ul className="mt-4 space-y-3">
        {roles.map((job) => (
          <RoleRow key={job.id} job={job} chip={colors.chip} />
        ))}
      </ul>

      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-4 self-start text-xs font-bold text-scale-purple hover:text-scale-purple-dark"
        >
          {open ? "Show fewer" : `Show ${hidden} more`}
        </button>
      ) : null}
    </article>
  );
}

type Props = {
  jobs: JobListing[];
  stats: InternshipStats | null;
  loading: boolean;
};

export function LandingInternshipBoard({ jobs, stats, loading }: Props) {
  const [category, setCategory] = useState(ALL);
  const [showAll, setShowAll] = useState(false);
  const [view, setView] = useState<BoardView>("cards");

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
  const groups = useMemo(() => groupJobsByCompany(filteredJobs), [filteredJobs]);
  const visible = showAll ? groups : groups.slice(0, INITIAL_CARDS);
  const visibleJobs = showAll ? filteredJobs : filteredJobs.slice(0, INITIAL_ROWS);
  const total = stats?.totalActive ?? 0;
  const canShowMore =
    view === "cards" ? groups.length > INITIAL_CARDS : filteredJobs.length > INITIAL_ROWS;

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

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {categories.length > 2 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by role">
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
          ) : (
            <div />
          )}
          <div
            className="inline-flex self-start rounded-full bg-white p-1 ring-1 ring-slate-200"
            role="group"
            aria-label="Listing view"
          >
            {(["cards", "table"] as const).map((mode) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setView(mode);
                    setShowAll(false);
                  }}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-all ${
                    active
                      ? "bg-scale-purple text-white shadow-md shadow-scale-purple/25"
                      : "text-slate-600 hover:text-scale-purple"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {loading && jobs.length === 0 ? (
          view === "table" ? (
            <div className="mt-8 h-64 animate-pulse rounded-3xl bg-slate-100" aria-label="Loading internships" />
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading internships">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="h-44 animate-pulse rounded-3xl bg-slate-100" />
              ))}
            </div>
          )
        ) : filteredJobs.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Internships sync every few hours. Check back soon.
          </p>
        ) : view === "table" ? (
          <div className="mt-8">
            <InternshipTable
              jobs={visibleJobs}
              loading={loading}
              recencyField="updated"
              recencyLabel="Added"
              emptyMessage="Internships sync every few hours. Check back soon."
            />
          </div>
        ) : (
          <div key={category} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((group, i) => (
              <CompanyCard key={group.key} group={group} index={i} />
            ))}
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
                {view === "table" ? "Show more internships" : "Show more companies"}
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
