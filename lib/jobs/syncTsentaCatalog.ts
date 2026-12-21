import { Tsenta, type CatalogJob, type CatalogJobsQuery } from "@tsenta/sdk";
import { supabase } from "@/lib/supabase";
import { normalizeTsentaCatalogJob } from "@/lib/jobs/normalizeTsentaCatalogJob";
import { getTsentaPartnerKey, tsentaNotConfiguredMessage } from "@/lib/tsenta/config";
import { US_STATES } from "@/lib/userLocation";
import type { JobSourceRow } from "@/types/jobListing";

export type TsentaCatalogSyncSlice = {
  fetched: number;
  internshipsKept: number;
  usKept: number;
  upserted: number;
  deactivated: number;
  errors: string[];
};

const TSENTA_SOURCE = {
  company: "Tsenta",
  company_slug: "tsenta",
  ats: "tsenta" as const,
  board_token: "catalog",
  careers_url: "https://docs.tsenta.com",
};

function postedWithinDays(): number {
  const raw = process.env.TSENTA_CATALOG_POSTED_DAYS?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 30;
  if (!Number.isFinite(n) || n < 1) return 30;
  return Math.min(30, Math.max(1, n));
}

function quotaReserve(): number {
  const raw = process.env.TSENTA_CATALOG_QUOTA_RESERVE?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 25;
  return Number.isFinite(n) && n >= 0 ? n : 25;
}

async function ensureTsentaSource(now: string): Promise<JobSourceRow | null> {
  const { data, error } = await supabase
    .from("job_sources")
    .upsert(
      {
        ...TSENTA_SOURCE,
        enabled: true,
        force_internship: false,
        last_synced_at: now,
      },
      { onConflict: "ats,board_token" }
    )
    .select("*")
    .single();

  if (error) return null;
  return data as JobSourceRow;
}

function baseQuery(): Omit<CatalogJobsQuery, "state" | "cursor"> {
  return {
    jobType: "INTERNSHIP",
    country: "US",
    canApply: true,
    postedWithinDays: postedWithinDays(),
    limit: 100,
  };
}

async function collectFromSearch(
  client: Tsenta,
  query: CatalogJobsQuery,
  into: Map<string, CatalogJob>,
  remainingQuota: { value: number | null }
): Promise<void> {
  for await (const job of client.catalog.searchJobsAll(query)) {
    if (remainingQuota.value !== null && remainingQuota.value <= 0) return;
    into.set(job.listingId, job);
    if (remainingQuota.value !== null) remainingQuota.value -= 1;
  }
}

/** US internships eligible for Auto Apply from the Tsenta jobs catalog. */
export async function syncTsentaCatalog(now: string): Promise<TsentaCatalogSyncSlice> {
  const slice: TsentaCatalogSyncSlice = {
    fetched: 0,
    internshipsKept: 0,
    usKept: 0,
    upserted: 0,
    deactivated: 0,
    errors: [],
  };

  const key = getTsentaPartnerKey();
  if (!key) {
    slice.errors.push(tsentaNotConfiguredMessage());
    return slice;
  }

  const client = new Tsenta({ apiKey: key, timeout: 60_000 });

  try {
    const usage = await client.catalog.usage();
    if (!usage.enabled) {
      slice.errors.push(
        "Tsenta jobs catalog is not enabled on this partner account. Ask Tsenta for jobs database access."
      );
      return slice;
    }

    const reserve = quotaReserve();
    let remaining: number | null =
      usage.remaining != null ? Math.max(0, usage.remaining - reserve) : null;
    if (remaining !== null && remaining <= 0) {
      slice.errors.push(
        `Tsenta jobs quota exhausted (${usage.used}/${usage.quota ?? "?"} used). Resets ${usage.resetsAt ?? "later"}.`
      );
      return slice;
    }

    const source = await ensureTsentaSource(now);
    if (!source) {
      slice.errors.push(
        "Could not upsert Tsenta source row (run supabase/migration_v20_tsenta_catalog.sql)"
      );
      return slice;
    }

    const byId = new Map<string, CatalogJob>();
    const quota = { value: remaining };

    await collectFromSearch(client, baseQuery(), byId, quota);
    for (const { code } of US_STATES) {
      if (quota.value !== null && quota.value <= 0) break;
      await collectFromSearch(client, { ...baseQuery(), state: code }, byId, quota);
    }

    slice.fetched = byId.size;

    const seenExternalIds = new Set<string>();
    const drafts = [...byId.values()]
      .map(normalizeTsentaCatalogJob)
      .filter((d): d is NonNullable<typeof d> => Boolean(d));

    for (const draft of drafts) {
      slice.internshipsKept++;
      slice.usKept++;
      seenExternalIds.add(draft.external_id);

      const { error: upsertErr } = await supabase.from("job_listings").upsert(
        {
          source_id: source.id,
          external_id: draft.external_id,
          company: draft.company,
          company_slug: draft.company_slug,
          title: draft.title,
          location_raw: draft.location_raw,
          city: draft.city,
          state: draft.state,
          country: draft.country,
          work_type: draft.work_type,
          role_category: draft.role_category,
          employment_type: draft.employment_type,
          experience_level: draft.experience_level,
          apply_url: draft.apply_url,
          description: draft.description,
          posted_at: draft.posted_at,
          tags: draft.tags,
          is_active: true,
          updated_at: now,
        },
        { onConflict: "source_id,external_id" }
      );

      if (upsertErr) {
        slice.errors.push(`Tsenta catalog: ${upsertErr.message}`);
      } else {
        slice.upserted++;
      }
    }

    const { data: existing } = await supabase
      .from("job_listings")
      .select("id, external_id")
      .eq("source_id", source.id)
      .eq("is_active", true);

    for (const row of existing ?? []) {
      if (!seenExternalIds.has(row.external_id)) {
        const { error: deactErr } = await supabase
          .from("job_listings")
          .update({ is_active: false, updated_at: now })
          .eq("id", row.id);
        if (!deactErr) slice.deactivated++;
      }
    }

    await deactivateLegacyBoardListings(now, source.id);

    await supabase
      .from("job_sources")
      .update({ last_synced_at: now })
      .eq("id", source.id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    slice.errors.push(`Tsenta catalog: ${msg}`);
  }

  return slice;
}

/** Hide Greenhouse/Lever/Fantastic rows when the board is catalog-driven. */
async function deactivateLegacyBoardListings(now: string, tsentaSourceId: string) {
  const { data: legacySources } = await supabase
    .from("job_sources")
    .select("id")
    .neq("id", tsentaSourceId);

  const ids = (legacySources ?? []).map((r) => r.id);
  if (ids.length === 0) return;

  await supabase
    .from("job_listings")
    .update({ is_active: false, updated_at: now })
    .in("source_id", ids)
    .eq("is_active", true);
}