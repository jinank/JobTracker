/** Paid monthly and lifetime plans are retired. Auto Apply credits live in `lib/autoApplyPack.ts`. */
export type PricingPlan = {
  id: string;
  name: string;
  price: string;
  cadence: string;
  note: string;
  features: string[];
  cta: string;
  highlight?: boolean;
  badge?: string;
  href?: string;
};

export const PRICING_PLANS: PricingPlan[] = [];

export function getPricingPlan(id: string): PricingPlan | undefined {
  return PRICING_PLANS.find((p) => p.id === id);
}
