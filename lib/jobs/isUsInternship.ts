import { US_STATE_ABBREVS } from "@/lib/jobs/constants";
import { shouldExcludeInternshipTitle } from "@/lib/jobs/internshipTitleQuality";

const INTERNSHIP_TITLE_RE =
  /\b(internship|co-?op|summer\s+(analyst|associate|intern)|new\s+grad\s+intern)\b/i;

const SEASON_INTERN_RE =
  /\b(20\d{2}\s+)?(summer|fall|spring|winter)\s+(intern(ship)?|analyst)\b/i;

const INTERN_WORD_RE = /\bintern\b(?!al|ational|et|ally)/i;

const NON_US_MARKERS = [
  /\bcanada\b/i,
  /\buk\b/i,
  /\bunited kingdom\b/i,
  /\beu\b/i,
  /\beurope\b/i,
  /\baustralia\b/i,
  /\bsydney\b/i,
  /\blondon\b/i,
  /\bberlin\b/i,
  /\bparis\b/i,
  /\btoronto\b/i,
  /\bvancouver\b/i,
  /\bmontreal\b/i,
  /\bindia\b/i,
  /\bsingapore\b/i,
  /\bserbia\b/i,
  /\bbelgrade\b/i,
];

const US_MARKERS = [
  /\bunited states\b/i,
  /\bu\.?s\.?a?\.?\b/i,
  /\bus\b/i,
  /\bremote\s*\(\s*us\s*\)/i,
  /\bremote\s*[-–]\s*us\b/i,
  /\bnorth america\b/i,
];

export function isInternshipTitle(title: string, forceInternship = false): boolean {
  if (forceInternship) return true;
  return (
    INTERNSHIP_TITLE_RE.test(title) ||
    INTERN_WORD_RE.test(title) ||
    SEASON_INTERN_RE.test(title)
  );
}

export function parseUsLocation(locationRaw: string): {
  country: string | null;
  city: string | null;
  state: string | null;
} {
  const loc = locationRaw.trim();
  if (!loc) return { country: null, city: null, state: null };

  for (const re of NON_US_MARKERS) {
    if (re.test(loc) && !US_MARKERS.some((u) => u.test(loc))) {
      return { country: null, city: null, state: null };
    }
  }

  if (US_MARKERS.some((u) => u.test(loc))) {
    return { country: "US", city: null, state: null };
  }

  // Multi-office strings: "San Francisco; New York" or "Remote - US; London"
  if (loc.includes(";") || loc.includes("|")) {
    const parts = loc.split(/[;|]/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (NON_US_MARKERS.some((re) => re.test(part)) && !US_MARKERS.some((u) => u.test(part))) {
        continue;
      }
      const sub = parseUsLocation(part);
      if (sub.country === "US") {
        return { country: "US", city: sub.city, state: sub.state };
      }
    }
  }

  const stateMatch = loc.match(/,\s*([A-Z]{2})\b/);
  if (stateMatch && US_STATE_ABBREVS.has(stateMatch[1])) {
    const city = loc.split(",")[0]?.trim() || null;
    return { country: "US", city, state: stateMatch[1] };
  }

  const parenState = loc.match(/\(([A-Z]{2})\)/);
  if (parenState && US_STATE_ABBREVS.has(parenState[1])) {
    return { country: "US", city: loc.split("(")[0]?.trim() || null, state: parenState[1] };
  }

  if (/\bremote\b/i.test(loc) && !NON_US_MARKERS.some((re) => re.test(loc))) {
    return { country: "US", city: null, state: null };
  }

  if (/\b(usa|u\.?s\.?)\b/i.test(loc)) {
    return { country: "US", city: null, state: null };
  }

  const usCities = [
    "San Francisco", "New York", "Seattle", "Boston", "Austin", "Chicago",
    "Los Angeles", "Denver", "Atlanta", "Miami", "Portland", "San Diego",
    "San Jose", "Palo Alto", "Mountain View", "Menlo Park", "Cambridge",
    "Washington", "Arlington", "Dallas", "Houston", "Philadelphia",
  ];
  for (const city of usCities) {
    if (loc.toLowerCase().includes(city.toLowerCase())) {
      return { country: "US", city, state: null };
    }
  }

  return { country: null, city: null, state: null };
}

export function isUsInternship(
  title: string,
  locationRaw: string,
  opts?: { forceInternship?: boolean }
): boolean {
  if (shouldExcludeInternshipTitle(title)) return false;
  if (!isInternshipTitle(title, opts?.forceInternship)) return false;
  const loc = locationRaw.trim();
  // Mixed strings like "Belgrade; Remote (US)" are not US internships.
  if (/\b(serbia|belgrade)\b/i.test(loc)) {
    const usCity = [
      "San Francisco", "New York", "Seattle", "Boston", "Austin", "Chicago",
      "Los Angeles", "Denver", "Atlanta", "Miami", "Portland", "San Diego",
    ].some((city) => loc.toLowerCase().includes(city.toLowerCase()));
    if (!usCity) return false;
  }
  const { country } = parseUsLocation(locationRaw);
  return country === "US";
}
