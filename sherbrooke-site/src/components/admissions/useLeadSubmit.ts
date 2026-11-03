"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAttribution } from "@/lib/analytics/client";
import type { LeadInput } from "@/lib/validation/lead";

export type SubmitState =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success"; duplicate: boolean }
  | { kind: "error"; code: "validation" | "rate_limited" | "unavailable" | "generic"; fields?: Record<string, string> };

function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // RFC4122 v4 fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Posts to /api/leads with anti-spam envelope + attribution. Resolves to
 * "success" ONLY when the server confirms the lead was stored.
 */
export function useLeadSubmit() {
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  const startedAt = useRef<number>(0);
  const key = useRef<string>("");

  useEffect(() => {
    startedAt.current = Date.now();
    key.current = uuid();
  }, []);

  const submit = useCallback(async (values: LeadInput & { website?: string }) => {
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          startedAt: startedAt.current,
          idempotencyKey: key.current,
          attribution: getAttribution(),
          page: window.location.pathname,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; duplicate?: boolean; error?: string; fields?: Record<string, string> };
      if (res.ok && json.ok) {
        const next: SubmitState = { kind: "success", duplicate: Boolean(json.duplicate) };
        setState(next);
        return next;
      }
      const code =
        json.error === "validation"
          ? "validation"
          : res.status === 429
            ? "rate_limited"
            : res.status === 503
              ? "unavailable"
              : "generic";
      const next: SubmitState = { kind: "error", code, fields: json.fields };
      setState(next);
      return next;
    } catch {
      const next: SubmitState = { kind: "error", code: "generic" };
      setState(next);
      return next;
    }
  }, []);

  const reset = useCallback(() => {
    startedAt.current = Date.now();
    key.current = uuid();
    setState({ kind: "idle" });
  }, []);

  return { state, submit, reset };
}
