export const TSENTA_DAILY_APPLY_CAP = 25;
export const TSENTA_RESUME_BUCKET = "resumes";
/** The resume link is fetched once, right when an application starts. */
export const TSENTA_SIGNED_URL_SECONDS = 60 * 15;

/** Server-only partner key. `sk_test_` keys run in the sandbox, any other key is live. */
export function getTsentaPartnerKey(): string | null {
  const key = process.env.TSENTA_PARTNER_KEY?.trim();
  return key || null;
}

export function isTsentaConfigured(): boolean {
  return Boolean(getTsentaPartnerKey());
}

export function getTsentaWebhookSecret(): string | null {
  const secret = process.env.TSENTA_WEBHOOK_SECRET?.trim();
  return secret || null;
}

export function tsentaNotConfiguredMessage(): string {
  return "Auto Apply is not available right now. Open the listing and apply on the company site.";
}

/** When set, internship sync still pulls Greenhouse/Lever/Fantastic (default: Tsenta catalog only). */
export function internshipSyncUsesLegacyBoards(): boolean {
  return process.env.INTERNSHIP_SYNC_LEGACY === "true";
}

/** Primary listing ingest: Tsenta jobs catalog when a partner key is set. */
export function internshipSyncUsesTsentaCatalog(): boolean {
  return isTsentaConfigured() && !internshipSyncUsesLegacyBoards();
}
