"use client";

import { useState } from "react";
import type { JobListing } from "@/types/jobListing";
import { LoginLink } from "@/components/LoginLink";
import { AUTO_APPLY_PACK_LABEL } from "@/lib/autoApplyPack";
import { isInFlightStatus, type PublicTsentaApplication } from "@/lib/tsenta/types";

const linkClass =
  "inline-flex rounded-lg border border-scale-purple/25 bg-scale-mist/40 px-3 py-1.5 text-xs font-semibold text-scale-purple transition-colors hover:bg-scale-purple hover:text-white";

const primaryClass =
  "inline-flex rounded-lg bg-scale-purple px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-scale-purple-dark disabled:opacity-60";

const quietLinkClass =
  "text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-scale-purple hover:underline";

type Props = {
  job: JobListing;
  /** Show the one-click Auto Apply control. Off: a plain link to the company site. */
  autoApply?: boolean;
  /** No company apply link — prompt sign-in (public landing / listing pages). */
  requireSignIn?: boolean;
  signInCallbackUrl?: string;
  application?: PublicTsentaApplication;
  profileReady?: boolean;
  /** Credits left, or null while loading. One application uses one. */
  credits?: number | null;
  onApply?: (job: JobListing) => void | Promise<void>;
  onNeedProfile?: () => void;
  onBuyCredits?: () => void;
  onAnswer?: (application: PublicTsentaApplication) => void;
};

export function InternshipApplyButton({
  job,
  autoApply = false,
  requireSignIn = false,
  signInCallbackUrl = "/find-internships",
  application,
  profileReady = false,
  credits = null,
  onApply,
  onNeedProfile,
  onBuyCredits,
  onAnswer,
}: Props) {
  const [starting, setStarting] = useState(false);

  const siteLink = (label: string, className: string) => {
    if (!job.applyUrl) return null;
    return (
      <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
      </a>
    );
  };

  if (requireSignIn) {
    return (
      <LoginLink
        label="Sign in to apply"
        callbackUrl={signInCallbackUrl}
        className={linkClass}
      />
    );
  }

  if (application?.status === "submitted") {
    return (
      <span className="inline-flex rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
        Applied
      </span>
    );
  }

  if (application?.status === "needs_answers") {
    return (
      <button
        type="button"
        onClick={() => onAnswer?.(application)}
        className="inline-flex rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-600"
      >
        Answer {application.questions.length === 1 ? "1 question" : "questions"}
      </button>
    );
  }

  if (starting || (application && isInFlightStatus(application.status))) {
    return (
      <span className="inline-flex rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
        Applying…
      </span>
    );
  }

  if (!autoApply) {
    return siteLink("Apply", linkClass) ?? (
      <span className="text-xs text-slate-400">Sign in to apply</span>
    );
  }

  const failed = application?.status === "failed";
  const outOfCredits = credits !== null && credits <= 0;

  async function handleAutoApply() {
    if (!profileReady) {
      onNeedProfile?.();
      return;
    }
    if (outOfCredits) {
      onBuyCredits?.();
      return;
    }
    setStarting(true);
    try {
      await onApply?.(job);
    } finally {
      setStarting(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      {failed ? (
        <span className="max-w-[12rem] text-right text-[10px] font-medium text-amber-800">
          {application?.failureReason ?? "The application did not go through."} Credit returned.
        </span>
      ) : null}
      <button
        type="button"
        onClick={handleAutoApply}
        disabled={credits === null}
        title={
          !profileReady
            ? "Finish your apply profile first"
            : outOfCredits
              ? "You're out of Auto Apply credits"
              : "Submits this application for you. Uses 1 credit."
        }
        className={profileReady ? primaryClass : linkClass}
      >
        {!profileReady
          ? "Upload PDF resume"
          : profileReady && outOfCredits
            ? AUTO_APPLY_PACK_LABEL
            : failed
              ? "Try Auto Apply again"
              : "Auto Apply"}
      </button>
      {siteLink("Apply on site", quietLinkClass)}
    </span>
  );
}
