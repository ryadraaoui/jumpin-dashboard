import { durationBuckets } from "@/content/taxonomy";
import { loc, type Program } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { normalize } from "@/lib/utils";

export type ProgramFilters = {
  q: string;
  cycle: string[];
  domain: string[];
  format: string[];
  duration: string[];
  language: string[];
};

export const emptyFilters: ProgramFilters = { q: "", cycle: [], domain: [], format: [], duration: [], language: [] };

const LIST_KEYS = ["cycle", "domain", "format", "duration", "language"] as const;

export function parseFilters(params: URLSearchParams | Record<string, string | string[] | undefined>): ProgramFilters {
  const get = (k: string): string | null => {
    if (params instanceof URLSearchParams) return params.get(k);
    const v = params[k];
    return Array.isArray(v) ? v.join(",") : (v ?? null);
  };
  const list = (k: string) =>
    (get(k) || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
  return {
    q: (get("q") || "").slice(0, 80),
    cycle: list("cycle"),
    domain: list("domain"),
    format: list("format"),
    duration: list("duration"),
    language: list("language"),
  };
}

export function filtersToQuery(f: ProgramFilters, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  for (const k of LIST_KEYS) if (f[k].length) p.set(k, f[k].join(","));
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: ProgramFilters) {
  return LIST_KEYS.reduce((n, k) => n + f[k].length, 0) + (f.q.trim() ? 1 : 0);
}

export function filterPrograms(programs: Program[], f: ProgramFilters, lang: Locale): Program[] {
  const terms = normalize(f.q).split(/\s+/).filter(Boolean);
  return programs.filter((p) => {
    if (f.cycle.length && !f.cycle.includes(p.cycle)) return false;
    if (f.domain.length && !f.domain.includes(p.domain)) return false;
    if (f.format.length && (!p.facts.format || !f.format.includes(p.facts.format))) return false;
    if (f.language.length && !p.facts.languages.some((l) => f.language.includes(l))) return false;
    if (f.duration.length) {
      const m = p.facts.durationMonths;
      if (m == null) return false;
      const ok = durationBuckets.some((b) => f.duration.includes(b.id) && b.test(m));
      if (!ok) return false;
    }
    if (terms.length) {
      const hay = normalize(
        [loc(p.title, lang), loc(p.summary, lang), ...p.skills.map((s) => loc(s, lang)), ...p.careers.map((c) => loc(c, lang)), p.cycle].join(" "),
      );
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}
