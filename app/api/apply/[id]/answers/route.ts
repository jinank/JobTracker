import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";
import {
  getLocalApplication,
  syncApplicationFromTsenta,
  toPublicApplication,
  updateApplicationRow,
} from "@/lib/tsenta/applications";
import { answerApplication, TsentaApiError } from "@/lib/tsenta/client";
import { isMultiChoiceQuestion } from "@/lib/tsenta/types";

export const runtime = "nodejs";

/** The student's answers to the employer's screening questions, sent as they gave them. */
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: { answers?: unknown };
  try {
    body = (await request.json()) as { answers?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const row = await getLocalApplication(user.userId, params.id);
  if (!row || !row.tsenta_application_id) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }
  const questions = row.questions ?? [];
  if (row.status !== "needs_answers" || questions.length === 0) {
    return NextResponse.json(
      { error: "This application isn't waiting for answers.", application: toPublicApplication(row) },
      { status: 409 }
    );
  }

  const given =
    body.answers && typeof body.answers === "object"
      ? (body.answers as Record<string, unknown>)
      : {};

  const answers: { questionId: string; value: string | string[] }[] = [];
  for (const question of questions) {
    const raw = given[question.questionId];
    const allowed = new Set(question.choices.map((c) => c.value));

    if (isMultiChoiceQuestion(question)) {
      const picked = Array.isArray(raw)
        ? [...new Set(raw.filter((v): v is string => typeof v === "string"))]
        : [];
      if (picked.length === 0 || picked.some((v) => !allowed.has(v))) {
        return NextResponse.json({ error: `Answer "${question.label}".` }, { status: 400 });
      }
      answers.push({ questionId: question.questionId, value: picked });
      continue;
    }

    const value = typeof raw === "string" ? raw.trim() : "";
    if (!value || (allowed.size > 0 && !allowed.has(value))) {
      return NextResponse.json({ error: `Answer "${question.label}".` }, { status: 400 });
    }
    answers.push({ questionId: question.questionId, value });
  }

  try {
    await answerApplication(row.tsenta_application_id, user.userId, answers);
  } catch (err) {
    if (err instanceof TsentaApiError && err.status === 409) {
      // No longer waiting on these questions: show where it stands now.
      const current = await syncApplicationFromTsenta(row);
      return NextResponse.json({ application: toPublicApplication(current) });
    }
    if (err instanceof TsentaApiError && err.status === 422) {
      // The questions changed or an answer didn't fit: reload them for the student.
      const current = await syncApplicationFromTsenta(row);
      return NextResponse.json(
        { error: err.message, application: toPublicApplication(current) },
        { status: 400 }
      );
    }
    console.error(
      "[auto-apply] answers failed",
      err instanceof TsentaApiError ? `${err.status} ${err.code}` : "unknown"
    );
    return NextResponse.json(
      { error: "We couldn't send your answers. Try again in a moment." },
      { status: 502 }
    );
  }

  const updated = await updateApplicationRow(row.id, { status: "running", questions: null });
  return NextResponse.json(
    { application: toPublicApplication(updated ?? row) },
    { status: 202 }
  );
}
