"use client";

import type { PublicTsentaApplication } from "@/lib/tsenta/types";
import {
  AUTO_APPLY_STATUS_PILL,
  autoApplyStatusLabel,
  autoApplyStatusTone,
} from "@/lib/tsenta/display";
import { formatRelativeTime } from "@/lib/utils";

type Props = {
  applications: PublicTsentaApplication[];
  loading?: boolean;
  onAnswer?: (application: PublicTsentaApplication) => void;
};

function StatusPill({ status }: { status: string }) {
  const tone = autoApplyStatusTone(status);
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${AUTO_APPLY_STATUS_PILL[tone]}`}
    >
      {autoApplyStatusLabel(status)}
    </span>
  );
}

export function AutoApplyHistoryPanel({ applications, loading, onAnswer }: Props) {
  return (
    <section
      id="my-auto-applies"
      className="mb-6 scroll-mt-24 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">My Auto Applies</h2>
          <p className="mt-1 max-w-2xl text-xs text-slate-600">
            Live status for applications submitted with Auto Apply. Submitted ones also appear in your{" "}
            <a href="#application-pipeline" className="font-medium text-scale-purple hover:text-scale-purple-dark">
              pipeline below
            </a>
            . Employer mail goes to your application inbox, not your personal email.
          </p>
        </div>
        {!loading && applications.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {applications.length} total
          </span>
        )}
      </div>

      {loading && applications.length === 0 ? (
        <div className="flex justify-center py-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-scale-purple border-t-transparent" />
        </div>
      ) : applications.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-3 py-4 text-xs text-slate-500">
          After you use Auto Apply on a listing, it will show up here with status updates.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-2 pr-3 font-semibold">Company</th>
                <th className="pb-2 pr-3 font-semibold">Role</th>
                <th className="pb-2 pr-3 font-semibold">Status</th>
                <th className="pb-2 pr-3 font-semibold">When</th>
                <th className="pb-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => {
                const company = app.company.trim() || "Unknown company";
                const role = app.roleTitle.trim() || "Internship";
                const failed = app.status === "failed";
                return (
                  <tr key={app.id} className="align-top">
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{company}</td>
                    <td className="max-w-[12rem] py-2.5 pr-3 text-slate-700">
                      <span className="line-clamp-2">{role}</span>
                      {failed && app.failureReason ? (
                        <span className="mt-1 block text-[11px] font-medium text-amber-800">
                          {app.failureReason}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusPill status={app.status} />
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-xs text-slate-500">
                      {app.createdAt ? formatRelativeTime(app.createdAt) : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {app.status === "needs_answers" && onAnswer ? (
                          <button
                            type="button"
                            onClick={() => onAnswer(app)}
                            className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600"
                          >
                            Answer
                          </button>
                        ) : null}
                        {app.applyUrl ? (
                          <a
                            href={app.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Posting
                          </a>
                        ) : null}
                        {app.chainId ? (
                          <a
                            href="#application-pipeline"
                            className="rounded-lg border border-scale-purple/25 px-2.5 py-1 text-[11px] font-semibold text-scale-purple hover:bg-scale-mist/40"
                          >
                            Pipeline
                          </a>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}