"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApplyProfilePublic } from "@/lib/tsenta/profile";

export type ApplyProfileState = {
  profile: ApplyProfilePublic | null;
  hasPdfResume: boolean;
  resumeFilename: string | null;
  ready: boolean;
  configured: boolean;
  missingFields: string[];
  configuredMessage: string | null;
  tsentaInboxAddress: string | null;
};

const EMPTY: ApplyProfileState = {
  profile: null,
  hasPdfResume: false,
  resumeFilename: null,
  ready: false,
  configured: false,
  missingFields: [],
  configuredMessage: null,
  tsentaInboxAddress: null,
};

function toState(data: Record<string, unknown>): ApplyProfileState {
  return {
    profile: (data.profile as ApplyProfilePublic | undefined) ?? null,
    hasPdfResume: data.hasPdfResume === true,
    resumeFilename: typeof data.resumeFilename === "string" ? data.resumeFilename : null,
    ready: data.ready === true,
    configured: data.configured === true,
    missingFields: Array.isArray(data.missingFields) ? (data.missingFields as string[]) : [],
    configuredMessage:
      typeof data.configuredMessage === "string" ? data.configuredMessage : null,
    tsentaInboxAddress:
      typeof data.tsentaInboxAddress === "string" ? data.tsentaInboxAddress : null,
  };
}

export function useApplyProfile() {
  const [state, setState] = useState<ApplyProfileState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/apply/profile");
      if (res.status === 401) {
        setState(EMPTY);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Failed to load apply profile");
        return;
      }
      setState(toState(data));
      setError(null);
    } catch {
      setError("Failed to load apply profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (patch: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/apply/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Failed to save apply profile");
        return false;
      }
      setState(toState(data));
      return true;
    } catch {
      setError("Failed to save apply profile");
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  return { ...state, loading, saving, error, refresh, save };
}
