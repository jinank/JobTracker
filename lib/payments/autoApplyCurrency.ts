/** Billing currency for Auto Apply credit packs (Dodo checkout). */
export type AutoApplyCurrency = "USD" | "INR";

export const AUTO_APPLY_CURRENCIES: AutoApplyCurrency[] = ["USD", "INR"];

export function isAutoApplyCurrency(value: unknown): value is AutoApplyCurrency {
  return value === "USD" || value === "INR";
}

export function detectAutoApplyCurrency(request: Request): AutoApplyCurrency {
  const country =
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    "";
  return country.toUpperCase() === "IN" ? "INR" : "USD";
}

export function autoApplyProductId(currency: AutoApplyCurrency): string | null {
  if (currency === "INR") {
    return (
      process.env.DODO_AUTO_APPLY_PRODUCT_ID_INR?.trim() ||
      process.env.DODO_AUTO_APPLY_PRODUCT_ID?.trim() ||
      null
    );
  }
  return (
    process.env.DODO_AUTO_APPLY_PRODUCT_ID_USD?.trim() ||
    process.env.DODO_AUTO_APPLY_PRODUCT_ID?.trim() ||
    null
  );
}

export function formatAutoApplyPackPrice(currency: AutoApplyCurrency): string {
  if (currency === "INR") {
    const paise = Number.parseInt(process.env.AUTO_APPLY_PACK_PRICE_INR_PAISE ?? "9900", 10);
    const rupees = Number.isFinite(paise) ? paise / 100 : 99;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(rupees);
  }
  return "$1";
}

export function autoApplyPackLabel(currency: AutoApplyCurrency): string {
  return `Buy 10 for ${formatAutoApplyPackPrice(currency)}`;
}