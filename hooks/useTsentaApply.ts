"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicTsentaApplication } from "@/lib/tsenta/types";

export type ApplyAnswers = Record<string, string | string[]>;

/** Running on our side: worth polling. An application waiting on the student is not. */
function isProgressing(status: string): boolean {
  return status === "queued" || status === "running" || status === "needs_review";
}

export function useTsentaApply(enabled: boolean) {
  const [byKey, setByKey] = useState<Record<string, PublicTsentaApplication>>({});
  const [credits, setCredits] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const inflight = useRef<Set<string>>(new Set());

  const upsert = useCallback((app: PublicTsentaApplication) => {
    setByKey((prev) => ({
      ...prev,
      [app.applyUrl]: app,
      ...(app.listingId ? { [app.listingId]: app } : {}),
    }));
  }, []);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch("/api/apply");
      if (res.status === 401) return;
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Failed to load Auto Apply status");
        return;
      }
      const next: Record<string, PublicTsentaApplication> = {};
      for (const app of (data.applications ?? []) as PublicTsentaApplication[]) {
        next[app.applyUrl] = app;
        if (app.listingId) next[app.listingId] = app;
      }
      setByKey(next);
      if (typeof data.credits === "number") setCredits(data.credits);
      setError(null);
    } catch {
      setError("Failed to load Auto Apply status");
    }
  }, [enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const poll = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/apply/${id}`);
        const data = await res.json();
        if (res.ok && data.application) {
          const app = data.application as PublicTsentaApplication;
          upsert(app);
          // A failed application returns its credit.
          if (app.status === "failed") void refresh();
        }
      } catch {
        /* keep last known status */
      }
    },
    [upsert, refresh]
  );

  const applications = useMemo(() => {
    const byId = new Map<string, PublicTsentaApplication>();
    for (const app of Object.values(byKey)) {
      if (!byId.has(app.id)) byId.set(app.id, app);
    }
    return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
  }, [byKey]);

  const progressingIds = useMemo(
    () =>
      [
        ...new Set(
          Object.values(byKey)
            .filter((app) => isProgressing(app.status))
            .map((app) => app.id)
        ),
      ].sort(),
    [byKey]
  );
  const progressingKey = progressingIds.join(",");

  useEffect(() => {
    if (!progressingKey) return;
    const ids = progressingKey.split(",");
    const timer = window.setInterval(() => {
      ids.forEach((id) => {
        void poll(id);
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [progressingKey, poll]);

  const apply = useCallback(
    async (input: { listingId: string; applyUrl: string }) => {
      const lock = input.listingId || input.applyUrl;
      if (inflight.current.has(lock)) return { ok: false as const, error: "Already applying." };
      inflight.current.add(lock);
      setError(null);
      try {
        const res = await fetch("/api/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId: input.listingId, applyUrl: input.applyUrl }),
        });
        const data = await res.json();
        if (data.application) {
          upsert(data.application as PublicTsentaApplication);
        }
        if (typeof data.credits === "number") setCredits(data.credits);
        if (data.needsCredits === true) {
          return { ok: false as const, needsCredits: true };
        }
        if (!res.ok) {
          const message = typeof data.error === "string" ? data.error : "Could not Auto Apply.";
          setError(message);
          return {
            ok: false as const,
            error: message,
            needsProfile: data.needsProfile === true,
          };
        }
        return { ok: true as const, application: data.application as PublicTsentaApplication };
      } catch {
        const message = "Could not Auto Apply.";
        setError(message);
        return { ok: false as const, error: message };
      } finally {
        inflight.current.delete(lock);
      }
    },
    [upsert]
  );

  /** Sends the student's answers to an application's screening questions. */
  const answer = useCallback(
    async (id: string, answers: ApplyAnswers): Promise<string | null> => {
      try {
        const res = await fetch(`/api/apply/${id}/answers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers }),
        });
        const data = await res.json();
        if (data.application) {
          upsert(data.application as PublicTsentaApplication);
        }
        if (!res.ok) {
          return typeof data.error === "string" ? data.error : "Could not send your answers.";
        }
        return null;
      } catch {
        return "Could not send your answers.";
      }
    },
    [upsert]
  );

  /** Sends the student to checkout for one pack of credits. */
  const buyCredits = useCallback(async () => {
    setBuying(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/auto-apply", { method: "POST" });
      const data = await res.json();
      if (res.ok && typeof data.url === "string") {
        window.location.href = data.url;
        return;
      }
      setError(typeof data.error === "string" ? data.error : "Could not start checkout.");
    } catch {
      setError("Could not start checkout.");
    }
    setBuying(false);
  }, []);

  /** After checkout: true when the payment is confirmed and the credits are on the account. */
  const confirmPurchase = useCallback(
    async (id: string, isPaymentId = false): Promise<boolean> => {
    try {
      const param = isPaymentId ? "payment_id" : "session_id";
      const res = await fetch(
        `/api/checkout/auto-apply?${param}=${encodeURIComponent(id)}`
      );
      const data = await res.json();
      if (typeof data.credits === "number") setCredits(data.credits);
      return res.ok && data.paid === true;
    } catch {
      return false;
    }
  },
    []
  );

  return {
    byKey,
    applications,
    credits,
    apply,
    answer,
    buyCredits,
    buying,
    confirmPurchase,
    refresh,
    error,
  };
}
