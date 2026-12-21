import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";
import { supabase } from "@/lib/supabase";
import {
  isTsentaConfigured,
  TSENTA_DAILY_APPLY_CAP,
  tsentaNotConfiguredMessage,
} from "@/lib/tsenta/config";
import {
  createApplication,
  ensureTsentaInboxForApply,
  isInFlightStatus,
  TsentaApiError,
} from "@/lib/tsenta/client";
import {
  getAutoApplyCredits,
  refundAutoApplyCredit,
  spendAutoApplyCredit,
} from "@/lib/autoApplyCredits";
import {
  countTodayApplies,
  findApplicationByUrl,
  listUserApplications,
  toPublicApplication,
  upsertApplicationRow,
} from "@/lib/tsenta/applications";
import {
  applyProfileMissingFields,
  emptyApplyProfile,
  isApplyProfileComplete,
  parseStoredApplyProfile,
  toCandidatePayload,
  userHasAutoApplyPdfResume,
} from "@/lib/tsenta/profile";
import { createResumeSignedUrl } from "@/lib/tsenta/resumeStorage";
import { isClearlyUnsupportedApplyUrl } from "@/lib/tsenta/unsupportedUrl";

export const runtime = "nodejs";

export async function GET() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const rows = await listUserApplications(user.userId);
    return NextResponse.json({
      applications: rows.map(toPublicApplication),
      credits: await getAutoApplyCredits(user.userId),
      configured: isTsentaConfigured(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load applications";
    const hint =
      message.includes("tsenta_applications") || message.includes("auto_apply_credits")
        ? "Auto Apply is not set up yet."
        : undefined;
    return NextResponse.json({ error: message, hint }, { status: 500 });
  }
}

/** The posting can't be applied to through Auto Apply; the student applies on the company site. */
const UNSUPPORTED_CODES = new Set([
  "invalid_job_url",
  "unsupported_ats",
  "unsupported_listing",
  "restricted_job",
  "blocked_employer",
  "job_board_link",
  "assessment_required",
  "sign_in_required",
  "site_paused",
  "unknown_sandbox_job",
]);

const PROFILE_CODES = new Set(["missing_fields", "invalid_candidate", "invalid_resume"]);

export async function POST(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!isTsentaConfigured()) {
    return NextResponse.json(
      { error: tsentaNotConfiguredMessage(), unsupported: false },
      { status: 503 }
    );
  }

  let body: { listingId?: unknown; applyUrl?: unknown };
  try {
    body = (await request.json()) as { listingId?: unknown; applyUrl?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const listingId = typeof body.listingId === "string" ? body.listingId.trim() : "";
  let applyUrl = typeof body.applyUrl === "string" ? body.applyUrl.trim() : "";
  let company = "";
  let roleTitle = "";
  let tsentaCatalogListingId: string | null = null;

  if (listingId) {
    const { data: listing, error } = await supabase
      .from("job_listings")
      .select("id, apply_url, company, title, external_id, job_sources!inner(ats)")
      .eq("id", listingId)
      .maybeSingle();
    if (error || !listing) {
      return NextResponse.json({ error: "Internship not found." }, { status: 404 });
    }
    applyUrl = String(listing.apply_url ?? "");
    company = String(listing.company ?? "");
    roleTitle = String(listing.title ?? "");
    const joinedSource = listing.job_sources as { ats: string } | { ats: string }[] | null;
    const sourceAts = Array.isArray(joinedSource) ? joinedSource[0]?.ats : joinedSource?.ats;
    if (sourceAts === "tsenta" && listing.external_id) {
      tsentaCatalogListingId = String(listing.external_id);
    }
  }

  if (!applyUrl) {
    return NextResponse.json({ error: "Missing apply URL." }, { status: 400 });
  }

  if (!tsentaCatalogListingId && isClearlyUnsupportedApplyUrl(applyUrl)) {
    return NextResponse.json(
      {
        error: "Auto Apply can't submit this posting. Apply on the company site instead.",
        unsupported: true,
        applyUrl,
      },
      { status: 422 }
    );
  }

  const existing = await findApplicationByUrl(user.userId, applyUrl);
  if (existing && (existing.status === "submitted" || isInFlightStatus(existing.status))) {
    return NextResponse.json({
      application: toPublicApplication(existing),
      alreadyApplied: existing.status === "submitted",
    });
  }

  const usedToday = await countTodayApplies(user.userId);
  if (usedToday >= TSENTA_DAILY_APPLY_CAP) {
    return NextResponse.json(
      { error: `Daily Auto Apply limit reached (${TSENTA_DAILY_APPLY_CAP}).` },
      { status: 429 }
    );
  }

  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("apply_profile, resume_storage_path, resume_filename")
    .eq("id", user.userId)
    .single();

  if (userError) {
    return NextResponse.json({ error: userError.message }, { status: 500 });
  }

  const profile = parseStoredApplyProfile(userRow.apply_profile);
  const hasPdfResume = userHasAutoApplyPdfResume(
    userRow.resume_storage_path,
    userRow.resume_filename
  );
  if (!isApplyProfileComplete(profile, hasPdfResume) || !profile) {
    const needsPdf =
      !hasPdfResume &&
      applyProfileMissingFields(profile ?? emptyApplyProfile()).length === 0;
    return NextResponse.json(
      {
        error: needsPdf
          ? "Upload a PDF resume in Match for me (TXT files work for matching only)."
          : "Finish your apply profile and upload a PDF resume first.",
        needsProfile: true,
        needsPdfResume: needsPdf,
      },
      { status: 400 }
    );
  }

  const resumeUrl = await createResumeSignedUrl(userRow.resume_storage_path);
  if (!resumeUrl) {
    return NextResponse.json(
      { error: "We couldn't read your resume. Upload the PDF again.", needsProfile: true },
      { status: 400 }
    );
  }

  // One credit per attempt, taken before the application starts and returned if it doesn't.
  const attemptId = crypto.randomUUID();
  const paid = await spendAutoApplyCredit(user.userId, attemptId);
  if (!paid) {
    return NextResponse.json(
      { error: "You're out of Auto Apply credits.", needsCredits: true, credits: 0 },
      { status: 402 }
    );
  }

  const rowBase = {
    ...(existing?.id ? { id: existing.id } : {}),
    user_id: user.userId,
    listing_id: listingId || existing?.listing_id || null,
    apply_url: applyUrl,
    company: company || existing?.company || "",
    role_title: roleTitle || existing?.role_title || "",
  };

  let remote: Awaited<ReturnType<typeof createApplication>>;
  try {
    const candidateEmail = await ensureTsentaInboxForApply(user.userId, {
      firstName: profile.firstName,
      lastName: profile.lastName,
    });
    remote = await createApplication({
      externalUserId: user.userId,
      candidate: toCandidatePayload(profile, candidateEmail, resumeUrl),
      idempotencyKey: attemptId,
      ...(tsentaCatalogListingId
        ? { listingId: tsentaCatalogListingId }
        : { jobUrl: applyUrl }),
    });
  } catch (err) {
    await refundAutoApplyCredit(user.userId, attemptId);
    const credits = await getAutoApplyCredits(user.userId);
    const apiError = err instanceof TsentaApiError ? err : null;

    if (apiError?.code === "already_applied") {
      const row = await upsertApplicationRow({ ...rowBase, status: "submitted" });
      return NextResponse.json({
        application: toPublicApplication(row),
        alreadyApplied: true,
        credits,
      });
    }
    if (apiError && UNSUPPORTED_CODES.has(apiError.code)) {
      return NextResponse.json(
        {
          error: "Auto Apply can't submit this posting. Apply on the company site instead.",
          unsupported: true,
          applyUrl,
          credits,
        },
        { status: 422 }
      );
    }
    if (apiError?.code === "job_closed" || apiError?.status === 410) {
      return NextResponse.json(
        { error: "This posting has closed.", unsupported: true, applyUrl, credits },
        { status: 410 }
      );
    }
    if (apiError && PROFILE_CODES.has(apiError.code)) {
      const fields = apiError.missingFields.length
        ? ` Missing: ${apiError.missingFields.join(", ")}.`
        : "";
      return NextResponse.json(
        {
          error: `Your apply profile needs a fix before we can apply.${fields} ${apiError.message}`.trim(),
          needsProfile: true,
          credits,
        },
        { status: 400 }
      );
    }

    // Anything else is on our side (provider balance, key, outage): never the student's problem.
    console.error("[auto-apply] create failed", apiError?.status, apiError?.code);
    return NextResponse.json(
      {
        error: "Auto Apply is unavailable right now. Your credit was returned.",
        unsupported: true,
        applyUrl,
        credits,
      },
      { status: 503 }
    );
  }

  const row = await upsertApplicationRow({
    ...rowBase,
    attempt_id: attemptId,
    tsenta_application_id: remote.id,
    ats: remote.ats,
    status: remote.status,
    failure_reason: null,
    questions: null,
  });

  return NextResponse.json(
    {
      application: toPublicApplication(row),
      credits: await getAutoApplyCredits(user.userId),
    },
    { status: 202 }
  );
}
