"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WORK_TYPES } from "@/lib/jobs/constants";
import { buildInternshipSearchUrl } from "@/lib/findJobsFilters";
import type { WorkTypeFilter } from "@/lib/findJobsFilters";
import { NEW_USER_WELCOME_AUTO_APPLY_CREDITS } from "@/lib/autoApplyPack";

const QUICK_TAGS: { label: string; href: string }[] = [
  { label: "Marketing", href: buildInternshipSearchUrl({ search: "marketing" }) },
  { label: "Software Engineering", href: buildInternshipSearchUrl({ roleCategory: "Software Engineering" }) },
  { label: "Remote", href: buildInternshipSearchUrl({ workType: "Remote" }) },
  { label: "Data & Analytics", href: buildInternshipSearchUrl({ roleCategory: "Data & Analytics" }) },
  { label: "This week", href: buildInternshipSearchUrl({ postedPreset: "week" }) },
  { label: "Design", href: buildInternshipSearchUrl({ roleCategory: "Design" }) },
];

type Props = {
  totalActive: number;
  onSearch?: (input: { search: string; location: string; workType: WorkTypeFilter }) => void;
};

export function LandingBrowseHero({ totalActive, onSearch }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [workType, setWorkType] = useState<WorkTypeFilter>("all");

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const payload = { search, location, workType };
    if (onSearch) {
      onSearch(payload);
      document.getElementById("latest-internships")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    router.push(
      buildInternshipSearchUrl({
        search,
        locationQuery: location,
        workType,
      })
    );
  }

  return (
    <section className="border-b border-slate-200 bg-white pb-8 pt-6 sm:pb-10 sm:pt-8" aria-labelledby="browse-hero-heading">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <div
          className="mb-6 inline-flex rounded-full bg-slate-100 p-1 text-sm font-semibold"
          role="tablist"
          aria-label="Job type"
        >
          <span
            className="rounded-full bg-slate-900 px-4 py-2 text-white shadow-sm"
            role="tab"
            aria-selected
          >
            Internships
          </span>
          <Link
            href="/find-internships"
            className="rounded-full px-4 py-2 text-slate-600 transition-colors hover:text-slate-900"
            role="tab"
          >
            Full search
          </Link>
        </div>

        <h1
          id="browse-hero-heading"
          className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
        >
          Find your next role
          <span className="mt-1 block text-2xl font-semibold text-slate-700 sm:text-3xl">
            Summer 2027 internships
          </span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
          {totalActive > 0 ? (
            <>
              <span className="font-semibold text-slate-800">{totalActive.toLocaleString()}</span> US
              internships from company career pages, updated daily.
            </>
          ) : (
            "US internships sourced from company career pages, not crowded job boards."
          )}
        </p>
        <p className="mx-auto mt-2 max-w-lg text-xs font-semibold text-emerald-700 sm:text-sm">
          🎁 Festive offer: sign up free and get {NEW_USER_WELCOME_AUTO_APPLY_CREDITS} Auto Apply
          credits on us.
        </p>

        <form
          onSubmit={submitSearch}
          className="mx-auto mt-8 flex max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm sm:flex-row sm:items-stretch sm:rounded-full sm:pl-1"
        >
          <label className="sr-only" htmlFor="browse-keyword">
            Keyword
          </label>
          <input
            id="browse-keyword"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title, keyword, or company"
            className="min-w-0 flex-1 border-0 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 sm:py-3.5"
          />
          <div className="hidden h-8 w-px self-center bg-slate-200 sm:block" aria-hidden />
          <label className="sr-only" htmlFor="browse-location">
            Location
          </label>
          <input
            id="browse-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, state, or Remote"
            className="min-w-0 flex-1 border-0 border-t border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:border-t-0 sm:py-3.5 sm:max-w-[11rem]"
          />
          <label className="sr-only" htmlFor="browse-work-type">
            Work type
          </label>
          <select
            id="browse-work-type"
            value={workType}
            onChange={(e) => setWorkType(e.target.value as WorkTypeFilter)}
            className="border-0 border-t border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 focus:outline-none sm:border-t-0 sm:max-w-[8.5rem] sm:py-3.5"
          >
            <option value="all">All types</option>
            {WORK_TYPES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="flex items-center justify-center gap-2 bg-[#F58220] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#e07518] sm:rounded-full sm:px-8"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {QUICK_TAGS.map((tag) => (
            <Link
              key={tag.label}
              href={tag.href}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white"
            >
              {tag.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}