"use client";

import { useState, type FormEvent } from "react";
import type { ApplyAnswers } from "@/hooks/useTsentaApply";
import {
  isMultiChoiceQuestion,
  type ApplyQuestion,
  type PublicTsentaApplication,
} from "@/lib/tsenta/types";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-scale-purple focus:outline-none focus:ring-2 focus:ring-scale-purple/20";

type Props = {
  application: PublicTsentaApplication;
  /** Resolves to an error message, or null once the answers are sent. */
  onSubmit: (answers: ApplyAnswers) => Promise<string | null>;
  onClose: () => void;
};

function QuestionInput({
  question,
  value,
  onChange,
}: {
  question: ApplyQuestion;
  value: string | string[];
  onChange: (value: string | string[]) => void;
}) {
  if (isMultiChoiceQuestion(question)) {
    const picked = Array.isArray(value) ? value : [];
    return (
      <div className="space-y-1.5">
        {question.choices.map((choice) => (
          <label key={choice.value} className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={picked.includes(choice.value)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...picked, choice.value]
                    : picked.filter((v) => v !== choice.value)
                )
              }
              className="h-4 w-4 rounded border-slate-300 text-scale-purple focus:ring-scale-purple/30"
            />
            {choice.label}
          </label>
        ))}
      </div>
    );
  }

  const text = typeof value === "string" ? value : "";

  if (question.choices.length > 0) {
    return (
      <select className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} required>
        <option value="">Select</option>
        {question.choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    );
  }

  if (question.kind === "textarea") {
    return (
      <textarea
        className={inputClass}
        rows={4}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    );
  }

  return (
    <input
      type={question.kind === "date" ? "date" : "text"}
      className={inputClass}
      value={text}
      onChange={(e) => onChange(e.target.value)}
      required
    />
  );
}

export function ApplyQuestionsDialog({ application, onSubmit, onClose }: Props) {
  const [answers, setAnswers] = useState<ApplyAnswers>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const unanswered = application.questions.find((q) => {
      const value = answers[q.questionId];
      return Array.isArray(value) ? value.length === 0 : !value?.trim();
    });
    if (unanswered) {
      setError(`Answer "${unanswered.label}".`);
      return;
    }
    setSending(true);
    setError(null);
    const failure = await onSubmit(answers);
    setSending(false);
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-questions-title"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="apply-questions-title" className="text-base font-bold text-slate-900">
          {application.company || "The employer"} asks a few more questions
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {application.roleTitle ? `${application.roleTitle}. ` : ""}
          Your answers go on the application exactly as you give them.
        </p>

        <div className="mt-5 space-y-4">
          {application.questions.map((question) => (
            <div key={question.questionId}>
              <p className="mb-1.5 text-sm font-medium text-slate-800">{question.label}</p>
              {question.section ? (
                <p className="-mt-1 mb-1.5 text-xs text-slate-500">{question.section}</p>
              ) : null}
              <QuestionInput
                question={question}
                value={answers[question.questionId] ?? ""}
                onChange={(value) =>
                  setAnswers((prev) => ({ ...prev, [question.questionId]: value }))
                }
              />
            </div>
          ))}
        </div>

        {error ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Later
          </button>
          <button
            type="submit"
            disabled={sending}
            className="rounded-lg bg-scale-purple px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-scale-purple-dark disabled:opacity-60"
          >
            {sending ? "Sending…" : "Send answers"}
          </button>
        </div>
      </form>
    </div>
  );
}
