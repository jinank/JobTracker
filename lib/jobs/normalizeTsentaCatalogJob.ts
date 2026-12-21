import type { CatalogJob } from "@tsenta/sdk";
import { inferRoleCategory } from "@/lib/jobs/inferRoleCategory";
import type { NormalizedJobDraft } from "@/lib/jobs/normalizeListing";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

function mapWorkType(workplace: CatalogJob["workplaceType"]): NormalizedJobDraft["work_type"] {
  if (workplace === "REMOTE") return "Remote";
  if (workplace === "HYBRID") return "Hybrid";
  return "On-site";
}

function locationLabel(job: CatalogJob): string {
  if (job.locations.length > 0) return job.locations[0]!;
  const city = job.cities[0];
  const state = job.states[0];
  if (city && state) return `${city}, ${state}`;
  if (state) return state;
  if (city) return city;
  return "United States";
}

function isUsJob(job: CatalogJob): boolean {
  const countries = job.countries.map((c) => c.toUpperCase());
  if (countries.includes("US") || countries.includes("USA")) return true;
  return job.states.length > 0;
}

export function normalizeTsentaCatalogJob(job: CatalogJob): NormalizedJobDraft | null {
  if (!job.canApply) return null;
  if (!isUsJob(job)) return null;
  if (job.jobType !== "INTERNSHIP") return null;

  const state = job.states[0] ?? null;
  const city = job.cities[0] ?? null;
  const locationRaw = locationLabel(job);

  return {
    external_id: job.listingId,
    company: job.companyName,
    company_slug: slugify(job.companyName),
    title: job.title,
    location_raw: locationRaw,
    city,
    state,
    country: "US",
    work_type: mapWorkType(job.workplaceType),
    role_category: inferRoleCategory(job.title),
    employment_type: "Internship",
    experience_level: "Intern",
    apply_url: job.url,
    description: "",
    posted_at: job.postedAt,
    tags: ["tsenta", "auto_apply"],
  };
}