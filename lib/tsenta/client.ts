import {
  APIConnectionError,
  APIError,
  Tsenta,
  TsentaError,
  type Answer,
  type ApplicationEvent,
  type ApplicationStatus,
  type Candidate,
} from "@tsenta/sdk";
import { getTsentaPartnerKey, tsentaNotConfiguredMessage } from "@/lib/tsenta/config";
import type { ApplyQuestion, TsentaApplicationStatus } from "@/lib/tsenta/types";

export type { TsentaApplicationStatus } from "@/lib/tsenta/types";
export { isInFlightStatus, isTerminalStatus } from "@/lib/tsenta/types";

/** The current state of an application, in this app's own shape. */
export type RemoteApplication = {
  id: string;
  status: TsentaApplicationStatus;
  ats: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  questions: ApplyQuestion[];
};

export class TsentaApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly missingFields: string[];

  constructor(message: string, status: number, code: string, missingFields: string[] = []) {
    super(message);
    this.name = "TsentaApiError";
    this.status = status;
    this.code = code;
    this.missingFields = missingFields;
  }
}

let cached: { key: string; client: Tsenta } | null = null;

function getClient(): Tsenta {
  const key = getTsentaPartnerKey();
  if (!key) {
    throw new TsentaApiError(tsentaNotConfiguredMessage(), 503, "not_configured");
  }
  if (cached?.key !== key) {
    cached = { key, client: new Tsenta({ apiKey: key, timeout: 20_000 }) };
  }
  return cached.client;
}

/** Students never see the provider's name. */
function scrub(message: string): string {
  return message.replace(/tsenta/gi, "Auto Apply");
}

function toApiError(err: unknown): TsentaApiError {
  if (err instanceof TsentaApiError) return err;
  if (err instanceof APIError) {
    return new TsentaApiError(
      scrub(err.message),
      err.status,
      err.code ?? "invalid_request",
      err.missingFields ?? []
    );
  }
  if (err instanceof APIConnectionError) {
    return new TsentaApiError("Auto Apply did not respond. Try again.", 503, "no_response");
  }
  if (err instanceof TsentaError) {
    return new TsentaApiError(scrub(err.message), 500, "client_error");
  }
  return new TsentaApiError("Auto Apply request failed.", 500, "unknown");
}

async function call<T>(run: (client: Tsenta) => Promise<T>): Promise<T> {
  try {
    return await run(getClient());
  } catch (err) {
    throw toApiError(err);
  }
}

const STATUS_MAP: Record<ApplicationStatus, TsentaApplicationStatus> = {
  QUEUED: "queued",
  SUBMITTING: "running",
  NEEDS_ANSWERS: "needs_answers",
  NEEDS_REVIEW: "needs_review",
  SUBMITTED: "submitted",
  FAILED: "failed",
};

export function mapRemoteStatus(status: string): TsentaApplicationStatus {
  return STATUS_MAP[status as ApplicationStatus] ?? "running";
}

function toQuestions(event: ApplicationEvent): ApplyQuestion[] {
  if (event.status !== "NEEDS_ANSWERS") return [];
  return (event.questions ?? []).map((q) => ({
    questionId: q.questionId,
    label: q.label,
    kind: q.kind ?? "text",
    section: q.section ?? null,
    choices:
      q.choices ??
      (q.options ?? []).map((value) => ({ label: value, value })),
  }));
}

export function toRemoteApplication(event: ApplicationEvent): RemoteApplication {
  // `failure` is newer than the SDK's types; read it when the API sends it.
  const failure = (event as { failure?: { reason?: unknown; message?: unknown } | null }).failure;
  const failed = event.status === "FAILED";
  const failureCode = failed
    ? (typeof failure?.reason === "string" ? failure.reason : null) ??
      event.failureReason ??
      "submission_failed"
    : null;
  const failureMessage = failed
    ? typeof failure?.message === "string"
      ? scrub(failure.message)
      : "The application did not go through."
    : null;

  return {
    id: event.applicationId,
    status: mapRemoteStatus(event.status),
    ats: event.ats ?? null,
    failureCode,
    failureMessage,
    questions: toQuestions(event),
  };
}

/**
 * Live applications need a mail source for employer verification codes. We use each member's
 * Tsenta inbox and send its address as the candidate email on applications.
 */
export async function getMemberInboxAddress(externalUserId: string): Promise<string | null> {
  try {
    return await call(async (client) => {
      const inbox = await client.members.inbox.get(externalUserId);
      return inbox.address ?? null;
    });
  } catch {
    return null;
  }
}

export async function ensureTsentaInboxForApply(
  externalUserId: string,
  names: { firstName: string; lastName: string }
): Promise<string> {
  return call(async (client) => {
    let inbox = await client.members.inbox.get(externalUserId);
    if (!inbox.address) {
      inbox = await client.members.inbox.create(externalUserId, {
        firstName: names.firstName,
        lastName: names.lastName,
      });
    }
    if (!inbox.address) {
      throw new TsentaApiError(
        "Could not set up your application inbox. Try again in a moment.",
        503,
        "inbox_not_created"
      );
    }
    await client.members.mailSource.set(externalUserId, { mailSource: "tsenta_inbox" });
    return inbox.address;
  });
}

export async function createApplication(input: {
  externalUserId: string;
  candidate: Candidate;
  /** One UUID per attempt; a retry of the same attempt reuses it. */
  idempotencyKey: string;
  /** Prefer listingId from the Tsenta catalog (stored as job_listings.external_id). */
  listingId?: string;
  jobUrl?: string;
}): Promise<{ id: string; status: TsentaApplicationStatus; ats: string | null }> {
  if (!input.listingId && !input.jobUrl) {
    throw new TsentaApiError("Missing job listing.", 400, "missing_job");
  }

  const accepted = await call((client) =>
    client.applications.create(
      {
        externalUserId: input.externalUserId,
        ...(input.listingId ? { listingId: input.listingId } : { jobUrl: input.jobUrl! }),
        candidate: input.candidate,
        reviewBeforeSubmit: false,
      },
      { idempotencyKey: input.idempotencyKey }
    )
  );
  return {
    id: accepted.applicationId,
    status: mapRemoteStatus(accepted.status),
    ats: accepted.ats ?? null,
  };
}

export async function getApplication(
  id: string,
  externalUserId: string
): Promise<RemoteApplication> {
  const event = await call((client) =>
    client.applications.get(id, { member: externalUserId })
  );
  return toRemoteApplication(event);
}

export async function answerApplication(
  id: string,
  externalUserId: string,
  answers: { questionId: string; value: string | string[] }[]
): Promise<void> {
  await call((client) =>
    client.applications.answer(
      id,
      // The API takes a list for "select all that apply"; the SDK's type is narrower.
      { answers: answers as unknown as Answer[] },
      { member: externalUserId }
    )
  );
}
