import { getTsentaPartnerKey, getTsentaWebhookSecret } from "@/lib/tsenta/config";

export type TsentaHealthResult =
  | {
      ok: true;
      mode: "sandbox" | "live";
      partnerBalanceCents: number;
      partnerReservedCents: number;
      catalogEnabled: boolean;
      catalogRemaining: number | null;
      webhookSecretConfigured: boolean;
    }
  | {
      ok: false;
      code: "not_configured" | "api_error";
      error: string;
      webhookSecretConfigured: boolean;
    };

export async function checkTsentaPartnerHealth(): Promise<TsentaHealthResult> {
  const webhookSecretConfigured = Boolean(getTsentaWebhookSecret());
  const key = getTsentaPartnerKey();
  if (!key) {
    return {
      ok: false,
      code: "not_configured",
      error: "TSENTA_PARTNER_KEY is not set.",
      webhookSecretConfigured,
    };
  }

  const mode = key.startsWith("sk_test_") ? "sandbox" : "live";

  try {
    const { Tsenta } = await import("@tsenta/sdk");
    const client = new Tsenta({ apiKey: key, timeout: 30_000 });
    const usage = await client.usage.get();
    let catalogEnabled = false;
    let catalogRemaining: number | null = null;
    try {
      const catalog = await client.catalog.usage();
      catalogEnabled = catalog.enabled;
      catalogRemaining =
        typeof catalog.remaining === "number" ? catalog.remaining : null;
    } catch {
      catalogEnabled = false;
    }

    return {
      ok: true,
      mode,
      partnerBalanceCents: usage.balanceCents,
      partnerReservedCents: usage.reservedCents,
      catalogEnabled,
      catalogRemaining,
      webhookSecretConfigured,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tsenta API request failed.";
    return {
      ok: false,
      code: "api_error",
      error: message,
      webhookSecretConfigured,
    };
  }
}