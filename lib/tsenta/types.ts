export type TsentaApplicationStatus =
  | "queued"
  | "running"
  | "needs_answers"
  | "needs_review"
  | "submitted"
  | "failed";

export type ApplyQuestionChoice = { label: string; value: string };

/** A screening question the employer's form asks that the profile cannot answer. */
export type ApplyQuestion = {
  questionId: string;
  label: string;
  kind: string;
  section: string | null;
  choices: ApplyQuestionChoice[];
};

export type PublicTsentaApplication = {
  id: string;
  listingId: string | null;
  applyUrl: string;
  company: string;
  roleTitle: string;
  ats: string | null;
  status: TsentaApplicationStatus | string;
  failureReason: string | null;
  chainId: string | null;
  questions: ApplyQuestion[];
  /** Application row created_at (ms). */
  createdAt: number;
};

export function isInFlightStatus(status: string): boolean {
  return (
    status === "queued" ||
    status === "running" ||
    status === "needs_answers" ||
    status === "needs_review"
  );
}

export function isTerminalStatus(status: string): boolean {
  return status === "submitted" || status === "failed";
}

export function isMultiChoiceQuestion(question: ApplyQuestion): boolean {
  return (
    question.choices.length > 0 &&
    (question.kind === "multi_select" || question.kind === "checkbox")
  );
}
