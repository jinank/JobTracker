import { NextResponse } from "next/server";
import { queryInternships } from "@/lib/jobs/queryInternships";
import { getInternshipUserPrefs } from "@/lib/jobs/getInternshipUserPrefs";
import { parseInternshipQueryParams } from "@/lib/findJobsFilters";
import { stripApplyUrlsFromResult } from "@/lib/jobs/publicListingAccess";
import { getAppUser } from "@/lib/requirePaid";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const params = parseInternshipQueryParams(searchParams);

    const user = await getAppUser();
    let userPrefs = null;
    if (params.forMe && user) {
      userPrefs = await getInternshipUserPrefs(user.userId);
    }

    let result = await queryInternships(params, userPrefs);
    if (!user) {
      result = stripApplyUrlsFromResult(result);
    }
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
        "CDN-Cache-Control": "no-store",
        "Vercel-CDN-Cache-Control": "no-store",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load internships";
    const hint =
      message.includes("job_listings") || message.includes("relation")
        ? "Run supabase/migration_v9_internship_jobs.sql and seed sources."
        : undefined;
    return NextResponse.json(
      {
        error: message,
        hint,
        jobs: [],
        total: 0,
        stats: { totalActive: 0, companies: 0, lastSyncedAt: null, dbHost: null },
      },
      { status: message.includes("relation") ? 503 : 500 }
    );
  }
}
