"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

/** After login, attach a stored referral code to a brand-new account. */
export function ReferralClaim() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;
    void fetch("/api/referral/claim", { method: "POST" }).catch(() => {
      /* non-fatal */
    });
  }, [status]);

  return null;
}
