/** One pack: 10 Auto Apply credits for $1. One credit is one application. Safe to import in the browser. */
export const AUTO_APPLY_PACK_CREDITS = 10;
export const AUTO_APPLY_PACK_PRICE_CENTS = 100;
export const AUTO_APPLY_PACK_LABEL = "Buy 10 for $1";
export const AUTO_APPLY_CHECKOUT_KIND = "auto_apply_credits";

/** Free Auto Apply attempts granted once per new account (ledger ref is per user). */
export const NEW_USER_WELCOME_AUTO_APPLY_CREDITS = AUTO_APPLY_PACK_CREDITS;

/** Free Auto Apply attempts the referrer gets when a friend creates a new account. */
export const REFERRAL_AUTO_APPLY_CREDITS = 25;

/** Cookie that keeps a referral code across login. */
export const REFERRAL_COOKIE_NAME = "si_ref";

/** Query param on share links, e.g. /?ref=AB12CD34 */
export const REFERRAL_QUERY_PARAM = "ref";
