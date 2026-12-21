import DodoPayments from "dodopayments";

export type DodoEnvironment = "test_mode" | "live_mode";

export function getDodoEnvironment(): DodoEnvironment {
  const env = process.env.DODO_PAYMENTS_ENVIRONMENT?.trim().toLowerCase();
  return env === "live_mode" ? "live_mode" : "test_mode";
}

let cached: DodoPayments | null = null;
let cachedConfig: string | null = null;

export function isDodoPaymentsConfigured(): boolean {
  return Boolean(process.env.DODO_PAYMENTS_API_KEY?.trim());
}

export function dodoClient(): DodoPayments {
  const key = process.env.DODO_PAYMENTS_API_KEY?.trim();
  if (!key) {
    throw new Error("DODO_PAYMENTS_API_KEY is not set.");
  }
  const environment = getDodoEnvironment();
  const configKey = `${environment}:${key}`;
  if (cached && cachedConfig === configKey) return cached;

  cached = new DodoPayments({
    bearerToken: key,
    environment,
  });
  cachedConfig = configKey;
  return cached;
}

export function formatDodoCheckoutError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Failed to create checkout";
  if (/401|unauthorized/i.test(message)) {
    const mode = getDodoEnvironment();
    return `Dodo rejected the API key (401). Use the ${mode === "live_mode" ? "live" : "test"} key from Dodo Dashboard → Developer, and product IDs from the same mode.`;
  }
  return message;
}