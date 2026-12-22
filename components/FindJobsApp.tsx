"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { SiteNavApp } from "@/components/SiteNav";
import { AppHeaderActions } from "@/components/AppHeaderActions";
import { InternshipTable } from "@/components/InternshipTable";
import { ApplyProfileForm } from "@/components/ApplyProfileForm";
import { ApplyQuestionsDialog } from "@/components/ApplyQuestionsDialog";
import { useChains } from "@/hooks/useChains";
import { useInternships } from "@/hooks/useInternships";
import { useInternshipPreferences } from "@/hooks/useInternshipPreferences";
import { useApplyProfile } from "@/hooks/useApplyProfile";
import { useTsentaApply } from "@/hooks/useTsentaApply";
import { InternshipMatchPanel } from "@/components/InternshipMatchPanel";
import { AutoApplyHistoryPanel } from "@/components/AutoApplyHistoryPanel";
import type { JobListing } from "@/types/jobListing";
import type { PublicTsentaApplication } from "@/lib/tsenta/types";
import { AUTO_APPLY_PACK_CREDITS } from "@/lib/autoApplyPack";
import { countUniqueApplications } from "@/lib/uniqueApplications";
import { ROLE_CATEGORIES, WORK_TYPES } from "@/lib/jobs/constants";
import type {
  JobSortField,
  PostedPreset,
  SortDir,
  WorkTypeFilter,
} from "@/lib/findJobsFilters";

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

const POSTED_OPTIONS: { value: PostedPreset; label: string }[] = [
  { value: "all", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "30d", label: "Last 30 days" },
];

const SORT_OPTIONS: { value: JobSortField; label: string }[] = [
  { value: "updated", label: "Recently added" },
  { value: "posted", label: "Date posted" },
  { value: "company", label: "Company" },
  { value: "role", label: "Role" },
  { value: "location", label: "Location" },
];

function sortOptionLabel(field: JobSortField, dir: SortDir): string {
  switch (field) {
    case "updated":
      return dir === "asc" ? "Recently added (newest first)" : "Recently added (oldest first)";
    case "posted":
      return dir === "asc" ? "Date posted (newest first)" : "Date posted (oldest first)";
    case "company":
      return dir === "asc" ? "Company (A→Z)" : "Company (Z→A)";
    case "role":
      return dir === "asc" ? "Role (A→Z)" : "Role (Z→A)";
    case "location":
      return dir === "asc" ? "Location (A→Z)" : "Location (Z→A)";
  }
}

function FilterField({
  label,
  value,
  onChange,
  className = "",
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block min-w-[8.5rem] shrink-0 ${className}`.trim()}>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-scale-purple focus:outline-none focus:ring-2 focus:ring-scale-purple/20"
      >
        {children}
      </select>
    </label>
  );
}

export function FindJobsApp() {
  const { data: session } = useSession();
  const { chains } = useChains();
  const activeCount = countUniqueApplications(
    chains.filter(
      (c) => !["REJECTED", "GHOSTED", "WITHDRAWN"].includes(c.status)
    )
  );

  const [search, setSearch] = useState("");
  const [roleCategory, setRoleCategory] = useState("All roles");
  const [workType, setWorkType] = useState<WorkTypeFilter>("all");
  const [postedPreset, setPostedPreset] = useState<PostedPreset>("all");
  const [locationQuery, setLocationQuery] = useState("");
  const [sortField, setSortField] = useState<JobSortField>("updated");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const {
    prefs: matchPrefs,
    loading: matchLoading,
    saving: matchSaving,
    uploading: matchUploading,
    error: matchError,
    refresh: refreshMatchPrefs,
    savePrefs,
    uploadResume,
    removeResume,
  } = useInternshipPreferences();

  const applyProfile = useApplyProfile();
  const signedIn = Boolean(session?.user?.email);
  const canAutoApply = signedIn && applyProfile.configured;
  const {
    byKey: applyByKey,
    applications: autoApplyHistory,
    credits,
    apply: startApply,
    answer: sendAnswers,
    buyCredits,
    buying,
    confirmPurchase,
    refresh: refreshAutoApply,
    error: applyError,
  } = useTsentaApply(signedIn);
  const applyProfileRef = useRef<HTMLDivElement>(null);
  const matchPanelRef = useRef<HTMLDivElement>(null);
  const [answeringKey, setAnsweringKey] = useState<string | null>(null);
  const [creditNotice, setCreditNotice] = useState<string | null>(null);
  const answering = answeringKey ? applyByKey[answeringKey] : undefined;

  // Back from Dodo checkout: confirm payment, then clear return query params.
  useEffect(() => {
    const url = new URL(window.location.href);
    const paymentId = url.searchParams.get("payment_id");
    const sessionId = url.searchParams.get("credits_session");
    const confirmKey = paymentId ?? sessionId;
    if (!confirmKey) return;
    url.searchParams.delete("credits_session");
    url.searchParams.delete("payment_id");
    url.searchParams.delete("status");
    url.searchParams.delete("email");
    window.history.replaceState(null, "", url.toString());
    void confirmPurchase(confirmKey, Boolean(paymentId)).then((paid) => {
      setCreditNotice(
        paid
          ? `${AUTO_APPLY_PACK_CREDITS} Auto Apply credits added.`
          : "We couldn't confirm that payment yet. Your credits appear here once it clears."
      );
    });
  }, [confirmPurchase]);

  const filters = useMemo(
    () => ({
      search,
      roleCategory,
      workType,
      experienceLevel: "all",
      postedPreset,
      locationQuery,
      sortField,
      sortDir,
      page,
      pageSize,
      forMe: matchPrefs.matchEnabled,
    }),
    [
      search,
      roleCategory,
      workType,
      postedPreset,
      locationQuery,
      sortField,
      sortDir,
      page,
      pageSize,
      matchPrefs.matchEnabled,
    ]
  );

  const { jobs, total, stats, loading, error, refresh } = useInternships(filters);

  const refreshApplyProfile = applyProfile.refresh;

  const handleMatchChange = useCallback(() => {
    refreshMatchPrefs();
    refreshApplyProfile();
    refresh();
  }, [refreshMatchPrefs, refreshApplyProfile, refresh]);

  const focusApplyProfile = useCallback(() => {
    setMobileFiltersOpen(true);
  }, []);

  const focusAutoApplySetup = useCallback(() => {
    focusApplyProfile();
    const target = applyProfile.hasPdfResume
      ? applyProfileRef.current
      : matchPanelRef.current ?? applyProfileRef.current;
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!applyProfile.hasPdfResume) {
      setCreditNotice(
        "Auto Apply needs a PDF resume. Upload one in Match for me (TXT is for matching only)."
      );
    } else if (!applyProfile.ready) {
      setCreditNotice("Finish the apply profile form below, then try Auto Apply again.");
    }
  }, [focusApplyProfile, applyProfile.hasPdfResume, applyProfile.ready]);

  const handleAutoApply = useCallback(
    async (job: JobListing) => {
      const result = await startApply({ listingId: job.id, applyUrl: job.applyUrl });
      if (result.ok) {
        void applyProfile.refresh();
        void refreshAutoApply();
      }
      if ("needsProfile" in result && result.needsProfile) {
        focusAutoApplySetup();
      } else if (!result.ok && "error" in result && result.error) {
        setCreditNotice(result.error);
      }
      if ("needsCredits" in result && result.needsCredits) {
        void buyCredits();
      }
    },
    [startApply, focusAutoApplySetup, buyCredits, applyProfile.refresh, refreshAutoApply]
  );

  const handleAnswer = useCallback((application: PublicTsentaApplication) => {
    setAnsweringKey(application.applyUrl);
  }, []);

  const matchPanel = (
    <div ref={matchPanelRef} id="match-for-me">
    <InternshipMatchPanel
      prefs={matchPrefs}
      loading={matchLoading}
      saving={matchSaving}
      uploading={matchUploading}
      error={matchError}
      onSavePrefs={savePrefs}
      onUploadResume={uploadResume}
      onRemoveResume={removeResume}
      onPreferencesChange={handleMatchChange}
    />
    </div>
  );

  const applyPanel = signedIn ? (
    <div ref={applyProfileRef}>
      <ApplyProfileForm
        profile={applyProfile.profile}
        hasPdfResume={applyProfile.hasPdfResume}
        resumeFilename={applyProfile.resumeFilename}
        ready={applyProfile.ready}
        credits={credits}
        buying={buying}
        onBuyCredits={buyCredits}
        configured={applyProfile.configured}
        configuredMessage={applyProfile.configuredMessage}
        tsentaInboxAddress={applyProfile.tsentaInboxAddress}
        loading={applyProfile.loading}
        saving={applyProfile.saving}
        error={applyProfile.error}
        onSave={applyProfile.save}
      />
    </div>
  ) : null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const resetPage = useCallback(() => setPage(1), []);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (matchPrefs.matchEnabled) n++;
    if (search.trim()) n++;
    if (roleCategory !== "All roles") n++;
    if (workType !== "all") n++;
    if (postedPreset !== "all") n++;
    if (locationQuery.trim()) n++;
    return n;
  }, [matchPrefs.matchEnabled, search, roleCategory, workType, postedPreset, locationQuery]);

  async function clearFilters() {
    setRoleCategory("All roles");
    setWorkType("all");
    setPostedPreset("all");
    setLocationQuery("");
    setSearch("");
    setPage(1);
    if (matchPrefs.matchEnabled) {
      await savePrefs({ matchEnabled: false });
      handleMatchChange();
    }
  }

  const filtersBar = (
    <section
      className="mb-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 shadow-sm"
      aria-label="Internship filters"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">Filters</h2>
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {activeFilterCount} active
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Clear all filters
          </button>
        )}
      </div>

      <p className="mb-4 rounded-lg border border-violet-100 bg-violet-50/80 px-3 py-2 text-xs text-violet-900">
        USA internships only, sourced from company career pages.
      </p>

      <div className="flex flex-wrap items-end gap-x-3 gap-y-4">
        <label className="block min-w-[12rem] flex-1 basis-48">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            Search company, role, city
          </span>
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Search company, role, city"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-scale-purple focus:outline-none focus:ring-2 focus:ring-scale-purple/20"
            />
          </div>
        </label>

        <FilterField
          label="Date posted"
          value={postedPreset}
          onChange={(v) => {
            setPostedPreset(v as PostedPreset);
            resetPage();
          }}
        >
          {POSTED_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </FilterField>

        <FilterField
          label="Role category"
          value={roleCategory}
          className="min-w-[10rem]"
          onChange={(v) => {
            setRoleCategory(v);
            resetPage();
          }}
        >
          {ROLE_CATEGORIES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </FilterField>

        <FilterField
          label="Work type"
          value={workType}
          onChange={(v) => {
            setWorkType(v as WorkTypeFilter);
            resetPage();
          }}
        >
          <option value="all">All</option>
          {WORK_TYPES.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </FilterField>

        <label className="block min-w-[11rem] flex-1 basis-40">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">US location</span>
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => {
              setLocationQuery(e.target.value);
              resetPage();
            }}
            placeholder="e.g. San Francisco, CA, Remote"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-scale-purple focus:outline-none focus:ring-2 focus:ring-scale-purple/20"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-4 border-t border-slate-200 pt-4">
        <span className="pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">List</span>
        <FilterField
          label="Sort by"
          className="min-w-[12rem] max-w-xs flex-1"
          value={`${sortField}-${sortDir}`}
          onChange={(v) => {
            const [field, dir] = v.split("-") as [JobSortField, SortDir];
            setSortField(field);
            setSortDir(dir);
            setPage(1);
          }}
        >
          {SORT_OPTIONS.flatMap((o) => [
            <option key={`${o.value}-asc`} value={`${o.value}-asc`}>
              {sortOptionLabel(o.value, "asc")}
            </option>,
            <option key={`${o.value}-desc`} value={`${o.value}-desc`}>
              {sortOptionLabel(o.value, "desc")}
            </option>,
          ])}
        </FilterField>

        <FilterField
          label="Jobs per page"
          value={String(pageSize)}
          onChange={(v) => {
            setPageSize(Number(v));
            setPage(1);
          }}
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </FilterField>
      </div>
    </section>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteNavApp activeCount={activeCount}>
        <AppHeaderActions email={session?.user?.email} />
      </SiteNavApp>

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="mb-6">
            <p className="text-sm font-semibold text-emerald-600">Find Internships</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Fresh US internships, straight from the source
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Synced daily from company career pages, apply early, before the crowd finds them.
            </p>
          </div>
          <div className="flex flex-col items-start gap-8 xl:flex-row">
            <div className="min-w-0 w-full flex-1">
              <div className="mb-4 xl:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((o) => !o)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800"
                  aria-expanded={mobileFiltersOpen}
                >
                  <span>Match &amp; Auto Apply</span>
                  <svg
                    className={`h-4 w-4 text-slate-500 transition-transform ${mobileFiltersOpen ? "rotate-180" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>
                {mobileFiltersOpen && (
                  <div className="mt-3 space-y-3">
                    {matchPanel}
                    {applyPanel}
                  </div>
                )}
              </div>

              {filtersBar}

              {signedIn ? (
                <AutoApplyHistoryPanel
                  applications={autoApplyHistory}
                  loading={credits === null}
                  onAnswer={handleAnswer}
                />
              ) : null}

              {error && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {error}
                  <button
                    type="button"
                    onClick={() => refresh()}
                    className="ml-2 font-semibold text-amber-950 underline"
                  >
                    Retry
                  </button>
                </div>
              )}
              {applyError && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {applyError} You can still apply on the company site.
                </div>
              )}
              {creditNotice && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  {creditNotice}
                </div>
              )}

              <p className="mb-3 text-sm text-slate-600">
                <span className="font-semibold text-slate-900">{total}</span>
                {total === 1 ? " internship" : " internships"}
                {matchPrefs.matchEnabled ? (
                  <span className="text-violet-700"> matched for you</span>
                ) : null}
                {stats.companies > 0 ? (
                  <span className="text-slate-500">
                    {" "}
                    · {stats.companies} companies
                  </span>
                ) : null}
                {search.trim() ? (
                  <span className="text-slate-500"> matching &ldquo;{search.trim()}&rdquo;</span>
                ) : null}
              </p>

              {loading && jobs.length === 0 ? (
                <div className="flex justify-center py-16">
                  <div className="h-10 w-10 animate-spin rounded-full border-2 border-scale-purple border-t-transparent" />
                </div>
              ) : (
                <>
                  <InternshipTable
                    jobs={jobs}
                    loading={loading}
                    showWorkType={false}
                    recencyField="updated"
                    recencyLabel="Added"
                    autoApply={canAutoApply}
                    applicationsByKey={applyByKey}
                    profileReady={applyProfile.ready}
                    credits={credits}
                    onApply={handleAutoApply}
                    onNeedProfile={focusAutoApplySetup}
                    onBuyCredits={buyCredits}
                    onAnswer={handleAnswer}
                    emptyMessage={
                      matchPrefs.matchEnabled
                        ? "No internships match these filters. Try turning off “Show only relevant internships” or broaden your role picks."
                        : "No internships match these filters. Listings sync every few hours from company career pages."
                    }
                  />
                  {jobs.length === 0 && !loading && (
                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-xs font-semibold text-scale-purple hover:text-scale-purple-dark"
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </>
              )}

              {totalPages > 1 && (
                <nav
                  className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5"
                  aria-label="Pagination"
                >
                  <p className="text-xs text-slate-400">
                    Page {safePage} of {totalPages}
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </div>

            <aside
              className="hidden w-72 shrink-0 self-start space-y-4 xl:sticky xl:top-28 xl:block"
              aria-label="Match and Auto Apply"
            >
              {matchPanel}
              {applyPanel}
            </aside>
          </div>
        </div>
      </main>

      {answering && answering.status === "needs_answers" ? (
        <ApplyQuestionsDialog
          application={answering}
          onSubmit={(answers) => sendAnswers(answering.id, answers)}
          onClose={() => setAnsweringKey(null)}
        />
      ) : null}
    </div>
  );
}
