import type { JobListing } from "@/types/jobListing";
import type { InternshipsQueryResult } from "@/lib/jobs/queryInternships";

/** Public browse pages must not expose company apply URLs before sign-in. */
export function stripApplyUrls(jobs: JobListing[]): JobListing[] {
  return jobs.map((job) => ({ ...job, applyUrl: "" }));
}

export function stripApplyUrlsFromResult(result: InternshipsQueryResult): InternshipsQueryResult {
  return { ...result, jobs: stripApplyUrls(result.jobs) };
}