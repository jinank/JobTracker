import type { Candidate } from "@tsenta/sdk";

export type ApplyProfile = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  isOver18: boolean;
  isAuthorizedToWork: boolean;
  needsSponsorship: boolean;
  canWorkInPerson: boolean;
  canRelocate: boolean;
  canStartImmediately: boolean;
  university: string;
  degree: string;
};

export type ApplyProfilePublic = ApplyProfile;

const EMPTY: ApplyProfile = {
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "United States",
  zipCode: "",
  isOver18: true,
  isAuthorizedToWork: true,
  needsSponsorship: false,
  canWorkInPerson: true,
  canRelocate: false,
  canStartImmediately: true,
  university: "",
  degree: "",
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

export function emptyApplyProfile(): ApplyProfile {
  return { ...EMPTY };
}

export function parseStoredApplyProfile(raw: unknown): ApplyProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const firstName = asString(row.firstName);
  const lastName = asString(row.lastName);
  const phone = asString(row.phone);
  const address = asString(row.address);
  const city = asString(row.city);
  const state = asString(row.state);
  const country = asString(row.country) || EMPTY.country;
  const zipCode = asString(row.zipCode);
  const university = asString(row.university);
  const degree = asString(row.degree);

  return {
    firstName,
    lastName,
    phone,
    address,
    city,
    state,
    country,
    zipCode,
    isOver18: asBool(row.isOver18, true),
    isAuthorizedToWork: asBool(row.isAuthorizedToWork, true),
    needsSponsorship: asBool(row.needsSponsorship, false),
    canWorkInPerson: asBool(row.canWorkInPerson, true),
    canRelocate: asBool(row.canRelocate, false),
    canStartImmediately: asBool(row.canStartImmediately, true),
    university,
    degree,
  };
}

export function mergeApplyProfile(
  existing: ApplyProfile | null,
  patch: Record<string, unknown>
): ApplyProfile {
  const base = existing ?? emptyApplyProfile();
  return parseStoredApplyProfile({ ...base, ...patch }) ?? base;
}

export function applyProfileMissingFields(profile: ApplyProfile): string[] {
  const missing: string[] = [];
  if (!profile.firstName) missing.push("first name");
  if (!profile.lastName) missing.push("last name");
  if (!profile.phone) missing.push("phone");
  if (!profile.address) missing.push("address");
  if (!profile.city) missing.push("city");
  if (!profile.state) missing.push("state");
  if (!profile.country) missing.push("country");
  if (!profile.zipCode) missing.push("ZIP code");
  if (!profile.university) missing.push("university");
  if (!profile.degree) missing.push("degree");
  return missing;
}

/** Stored PDF in Supabase `resumes` bucket (TXT uploads do not count). */
export function userHasAutoApplyPdfResume(
  storagePath: string | null | undefined,
  filename: string | null | undefined
): boolean {
  if (!storagePath?.trim()) return false;
  const name = (filename ?? "").trim().toLowerCase();
  if (name.endsWith(".pdf")) return true;
  return storagePath.toLowerCase().endsWith(".pdf");
}

export function isApplyProfileComplete(
  profile: ApplyProfile | null,
  hasPdfResume: boolean
): boolean {
  if (!profile || !hasPdfResume) return false;
  return applyProfileMissingFields(profile).length === 0;
}

export function toPublicApplyProfile(profile: ApplyProfile | null): ApplyProfilePublic {
  const p = profile ?? emptyApplyProfile();
  return {
    firstName: p.firstName,
    lastName: p.lastName,
    phone: p.phone,
    address: p.address,
    city: p.city,
    state: p.state,
    country: p.country,
    zipCode: p.zipCode,
    isOver18: p.isOver18,
    isAuthorizedToWork: p.isAuthorizedToWork,
    needsSponsorship: p.needsSponsorship,
    canWorkInPerson: p.canWorkInPerson,
    canRelocate: p.canRelocate,
    canStartImmediately: p.canStartImmediately,
    university: p.university,
    degree: p.degree,
  };
}

export function splitDisplayName(name: string | null | undefined): {
  firstName: string;
  lastName: string;
} {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

/** US numbers typed as 10 digits become +1XXXXXXXXXX; anything else keeps its digits. */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D+/g, "");
  if (digits.length === 10) return `+1${digits}`;
  return digits ? `+${digits}` : "";
}

/** Only what the student entered: the form is answered from these fields. */
export function toCandidatePayload(
  profile: ApplyProfile,
  email: string,
  resumeUrl: string
): Candidate {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    email,
    phone: normalizePhone(profile.phone),
    zip: profile.zipCode,
    city: profile.city,
    state: profile.state,
    streetAddress: profile.address,
    resumeUrl,
    education: [{ school: profile.university, degree: profile.degree }],
    over18: profile.isOver18,
    authorizedToWorkInUS: profile.isAuthorizedToWork,
    needsSponsorship: profile.needsSponsorship,
    willingToRelocate: profile.canRelocate,
  };
}
