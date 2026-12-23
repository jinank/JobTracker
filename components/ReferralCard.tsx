"use client";

import { useEffect, useState } from "react";
import { REFERRAL_AUTO_APPLY_CREDITS } from "@/lib/autoApplyPack";

type ReferralPayload = {
  code: string;
  sharePath: string;
  referredCount: number;
  creditsEarned: number;
  creditsPerReferral: number;
};

export function ReferralCard({ compact = false }: { compact?: boolean }) {
  const [data, setData] = useState<ReferralPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/referral")
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            typeof body.error === "string" ? body.error : "Could not load referral link."
          );
        }
        if (!cancelled) setData(body as ReferralPayload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load referral link.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shareUrl =
    data && typeof window !== "undefined"
      ? `${window.location.origin}${data.sharePath}`
      : "";

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const credits = data?.creditsPerReferral ?? REFERRAL_AUTO_APPLY_CREDITS;

  return (
    <section
      className={
        compact
          ? "mt-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
          : "mb-6 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
      }
    >
      <h2 className="text-sm font-bold text-slate-900">Refer a friend</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Share your link. When a friend creates an account, you get {credits} free Auto
        Applies.
      </p>

      {error ? <p className="mt-2 text-xs text-rose-600">{error}</p> : null}

      {data ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={shareUrl}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
            aria-label="Referral link"
          />
          <button
            type="button"
            onClick={() => void copyLink()}
            className="rounded-lg bg-scale-purple px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-scale-purple-dark"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      ) : !error ? (
        <p className="mt-2 text-xs text-slate-500">Loading your link…</p>
      ) : null}

      {data ? (
        <p className="mt-2 text-[11px] text-slate-500">
          {data.referredCount === 0
            ? "No friends have joined with your link yet."
            : `${data.referredCount} friend${data.referredCount === 1 ? "" : "s"} joined · ${data.creditsEarned} Auto Applies earned.`}
        </p>
      ) : null}
    </section>
  );
}
