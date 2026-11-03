import type { MetadataRoute } from "next";
import { localePath, locales } from "@/i18n/config";
import { getPrograms } from "@/lib/cms";
import { absoluteUrl } from "@/lib/seo";

const STATIC_PATHS = [
  "/",
  "/formations",
  "/diplomes-parcours",
  "/vie-etudiante",
  "/admissions",
  "/admissions/candidater",
  "/campus",
  "/pourquoi-sherbrooke",
  "/contact",
  "/confidentialite",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const programs = await getPrograms();
  const paths = [...STATIC_PATHS, ...programs.map((p) => `/formations/${p.slug}`)];
  return paths.map((path) => ({
    url: absoluteUrl(localePath("fr", path)),
    changeFrequency: path.startsWith("/formations/") ? "monthly" : "weekly",
    priority: path === "/" ? 1 : path.startsWith("/formations") ? 0.8 : 0.6,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l === "fr" ? "fr-MA" : "en", absoluteUrl(localePath(l, path))])),
    },
  }));
}
