"use client";

import type { AnalyticsEventName, AnalyticsEvents } from "./events";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;
const UTM_STORAGE = "shb_attribution";

export type Attribution = Partial<Record<(typeof UTM_KEYS)[number], string>> & {
  landing_page?: string;
  referrer?: string;
};

/** Push a typed event to the GTM dataLayer. Safe no-op without GTM. */
export function track<E extends AnalyticsEventName>(event: E, props: AnalyticsEvents[E]) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...props });
  if (process.env.NODE_ENV !== "production") console.debug("[analytics]", event, props);
}

/** First-touch attribution, stored for the session only (no cookie). */
export function captureAttribution() {
  try {
    if (sessionStorage.getItem(UTM_STORAGE)) return;
    const params = new URLSearchParams(window.location.search);
    const data: Attribution = {};
    for (const k of UTM_KEYS) {
      const v = params.get(k);
      if (v) data[k] = v.slice(0, 200);
    }
    data.landing_page = window.location.pathname;
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) {
      data.referrer = document.referrer.slice(0, 300);
    }
    sessionStorage.setItem(UTM_STORAGE, JSON.stringify(data));
  } catch {
    /* storage unavailable — attribution is best effort */
  }
}

export function getAttribution(): Attribution {
  try {
    return JSON.parse(sessionStorage.getItem(UTM_STORAGE) || "{}") as Attribution;
  } catch {
    return {};
  }
}
