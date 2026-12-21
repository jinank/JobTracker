import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";
import { supabase } from "@/lib/supabase";
import { getMemberInboxAddress } from "@/lib/tsenta/client";
import { isTsentaConfigured, tsentaNotConfiguredMessage } from "@/lib/tsenta/config";
import {
  applyProfileMissingFields,
  isApplyProfileComplete,
  mergeApplyProfile,
  parseStoredApplyProfile,
  splitDisplayName,
  toPublicApplyProfile,
  userHasAutoApplyPdfResume,
} from "@/lib/tsenta/profile";

export const runtime = "nodejs";

const USER_COLUMNS =
  "name, city, state, country, apply_profile, resume_storage_path, resume_filename";

type UserApplyRow = {
  name: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  apply_profile: unknown;
  resume_storage_path: string | null;
  resume_filename: string | null;
};

async function profilePayload(row: UserApplyRow, userId: string) {
  const stored = parseStoredApplyProfile(row.apply_profile);
  const names = splitDisplayName(row.name);
  const profile =
    stored ??
    mergeApplyProfile(null, {
      firstName: names.firstName,
      lastName: names.lastName,
      city: row.city ?? "",
      state: row.state ?? "",
      country: row.country ?? "United States",
    });
  const hasPdf = userHasAutoApplyPdfResume(row.resume_storage_path, row.resume_filename);
  const configured = isTsentaConfigured();

  const tsentaInboxAddress = configured ? await getMemberInboxAddress(userId) : null;

  return {
    profile: toPublicApplyProfile(profile),
    hasPdfResume: hasPdf,
    resumeFilename: row.resume_filename,
    ready: isApplyProfileComplete(profile, hasPdf) && configured,
    configured,
    missingFields: applyProfileMissingFields(profile),
    configuredMessage: configured ? null : tsentaNotConfiguredMessage(),
    tsentaInboxAddress,
  };
}

function loadError(message: string) {
  const hint = message.includes("apply_profile") ? "Auto Apply is not set up yet." : undefined;
  return NextResponse.json({ error: message, hint }, { status: 500 });
}

export async function GET() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .eq("id", user.userId)
    .single();

  if (error) return loadError(error.message);

  return NextResponse.json(await profilePayload(data as UserApplyRow, user.userId));
}

export async function POST(request: Request) {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { data: existing, error: existingError } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .eq("id", user.userId)
    .single();

  if (existingError) return loadError(existingError.message);

  const row = existing as UserApplyRow;
  const merged = mergeApplyProfile(parseStoredApplyProfile(row.apply_profile), body);
  const missing = applyProfileMissingFields(merged);
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Add your ${missing.join(", ")}.` },
      { status: 400 }
    );
  }

  const { error: saveError } = await supabase
    .from("users")
    .update({ apply_profile: merged })
    .eq("id", user.userId);

  if (saveError) {
    return NextResponse.json({ error: saveError.message }, { status: 500 });
  }

  return NextResponse.json(await profilePayload({ ...row, apply_profile: merged }, user.userId));
}
