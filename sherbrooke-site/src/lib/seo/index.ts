import type { Metadata } from "next";
import { localePath, locales, type Locale } from "@/i18n/config";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, "");

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path === "/" ? "" : path}` || SITE_URL;
}

/** Canonical + hreflang alternates for a locale-agnostic path like "/formations". */
export function pageMetadata(lang: Locale, path: string, title: string, description: string): Metadata {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l === "fr" ? "fr-MA" : "en"] = absoluteUrl(localePath(l, path));
  languages["x-default"] = absoluteUrl(localePath("fr", path));
  const url = absoluteUrl(localePath(lang, path));
  return {
    title,
    description,
    alternates: { canonical: url, languages },
    openGraph: {
      title,
      description,
      url,
      siteName: "Académie de Sherbrooke",
      locale: lang === "fr" ? "fr_MA" : "en_US",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}
