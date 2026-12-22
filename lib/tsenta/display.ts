import type { TsentaApplicationStatus } from "@/lib/tsenta/types";

export type AutoApplyStatusTone = "neutral" | "progress" | "action" | "success" | "danger";

export function autoApplyStatusLabel(status: string): string {
  switch (status as TsentaApplicationStatus) {
    case "queued":
      return "Queued";
    case "running":
      return "Submitting";
    case "needs_answers":
      return "Needs your answers";
    case "needs_review":
      return "Under review";
    case "submitted":
      return "Submitted";
    case "failed":
      return "Failed";
    default:
      return "In progress";
  }
}

export function autoApplyStatusTone(status: string): AutoApplyStatusTone {
  switch (status as TsentaApplicationStatus) {
    case "submitted":
      return "success";
    case "failed":
      return "danger";
    case "needs_answers":
      return "action";
    case "needs_review":
      return "progress";
    case "queued":
    case "running":
      return "progress";
    default:
      return "neutral";
  }
}

export const AUTO_APPLY_STATUS_PILL: Record<AutoApplyStatusTone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  progress: "bg-blue-50 text-blue-800 ring-blue-100",
  action: "bg-amber-50 text-amber-900 ring-amber-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-100",
  danger: "bg-red-50 text-red-800 ring-red-100",
};