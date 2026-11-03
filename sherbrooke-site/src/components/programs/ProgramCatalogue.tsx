"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { domains, durationBuckets, formats, languagesLabel } from "@/content/taxonomy";
import { loc, type Program } from "@/content/types";
import { track } from "@/lib/analytics/client";
import { motionTokens } from "@/lib/motion";
import {
  activeFilterCount,
  emptyFilters,
  filterPrograms,
  filtersToQuery,
  parseFilters,
  type ProgramFilters,
} from "@/lib/programs/filter";
import { cn } from "@/lib/utils";
import { ProgramCard, cycleAbbr } from "./ProgramCard";
import { ProgramComparison } from "./ProgramComparison";

type ListKey = Exclude<keyof ProgramFilters, "q">;
type Option = { value: string; label: string; count: number };

export function ProgramCatalogue({
  lang,
  programs,
  initialFilters,
  initialCompare,
  cycleNames,
}: {
  lang: Locale;
  programs: Program[];
  initialFilters: ProgramFilters;
  initialCompare: string[];
  cycleNames: Record<string, string>;
}) {
  const t = getDictionary(lang);
  const reduce = useReducedMotion();
  const [f, setF] = useState<ProgramFilters>(initialFilters);
  const [compare, setCompare] = useState<string[]>(initialCompare);
  const [drawer, setDrawer] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const lastTracked = useRef("");

  const results = useMemo(() => filterPrograms(programs, f, lang), [programs, f, lang]);
  const count = activeFilterCount(f);

  // URL sync: filters push history entries (back/forward works), search typing replaces.
  const writeUrl = useCallback(
    (next: ProgramFilters, cmp: string[], mode: "push" | "replace") => {
      const qs = filtersToQuery(next, { compare: cmp.join(",") });
      const url = `${window.location.pathname}${qs}`;
      if (url === `${window.location.pathname}${window.location.search}`) return;
      window.history[mode === "push" ? "pushState" : "replaceState"](window.history.state, "", url);
    },
    [],
  );

  useEffect(() => {
    const onPop = () => {
      const p = new URLSearchParams(window.location.search);
      setF(parseFilters(p));
      setCompare((p.get("compare") || "").split(",").filter((s) => programs.some((x) => x.slug === s)).slice(0, 3));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [programs]);

  // Analytics (debounced, no PII).
  useEffect(() => {
    const key = filtersToQuery(f);
    if (!key || key === lastTracked.current) return;
    const id = window.setTimeout(() => {
      lastTracked.current = key;
      track("program_search", {
        query: f.q.trim().slice(0, 60) || undefined,
        cycle: f.cycle.join(",") || undefined,
        domain: f.domain.join(",") || undefined,
        format: f.format.join(",") || undefined,
        results: results.length,
        surface: "catalogue",
      });
    }, 800);
    return () => window.clearTimeout(id);
  }, [f, results.length]);

  const toggle = (key: ListKey, value: string) => {
    const has = f[key].includes(value);
    const next = { ...f, [key]: has ? f[key].filter((v) => v !== value) : [...f[key], value] };
    setF(next);
    writeUrl(next, compare, "push");
  };
  const setQuery = (q: string) => {
    const next = { ...f, q };
    setF(next);
    writeUrl(next, compare, "replace");
  };
  const reset = () => {
    setF(emptyFilters);
    writeUrl(emptyFilters, compare, "push");
  };

  const toggleCompare = (slug: string) => {
    let next: string[];
    if (compare.includes(slug)) next = compare.filter((s) => s !== slug);
    else if (compare.length >= 3) {
      setNotice(t.catalogue.compareMax);
      window.setTimeout(() => setNotice(""), 3000);
      return;
    } else next = [...compare, slug];
    setCompare(next);
    writeUrl(f, next, "replace");
  };
  const clearCompare = () => {
    setCompare([]);
    setCompareOpen(false);
    writeUrl(f, [], "replace");
  };
  const openCompare = () => {
    setCompareOpen(true);
    track("program_compare", { program_slugs: compare, count: compare.length });
  };

  // Facet options with counts (computed against the full catalogue).
  const facet = (key: ListKey, values: string[], label: (v: string) => string, match: (p: Program, v: string) => boolean): Option[] =>
    values.map((v) => ({ value: v, label: label(v), count: programs.filter((p) => match(p, v)).length })).filter((o) => o.count > 0 || f[key].includes(o.value));

  const groups: { key: ListKey; title: string; options: Option[] }[] = [
    {
      key: "cycle",
      title: t.finder.cycle,
      options: facet("cycle", ["daeu", "aec", "bachelor", "master"], (v) => cycleAbbr[v as Program["cycle"]], (p, v) => p.cycle === v),
    },
    {
      key: "domain",
      title: t.finder.domain,
      options: facet("domain", Object.keys(domains), (v) => loc(domains[v as keyof typeof domains], lang), (p, v) => p.domain === v),
    },
    {
      key: "duration",
      title: t.catalogue.duration,
      options: facet(
        "duration",
        durationBuckets.map((b) => b.id),
        (v) => loc(durationBuckets.find((b) => b.id === v)!.label, lang),
        (p, v) => p.facts.durationMonths != null && durationBuckets.find((b) => b.id === v)!.test(p.facts.durationMonths),
      ),
    },
    {
      key: "format",
      title: t.finder.format,
      options: facet("format", Object.keys(formats), (v) => loc(formats[v as keyof typeof formats], lang), (p, v) => p.facts.format === v),
    },
    {
      key: "language",
      title: t.catalogue.language,
      options: facet("language", ["fr", "en"], (v) => loc(languagesLabel[v as "fr" | "en"], lang), (p, v) => p.facts.languages.includes(v as "fr")),
    },
  ];

  const labelFor = (key: ListKey, value: string) => groups.find((g) => g.key === key)?.options.find((o) => o.value === value)?.label ?? value;

  const filterPanel = (idPrefix: string) => (
    <div className="space-y-8">
      <div className="relative">
        <label htmlFor={`${idPrefix}-q`} className="label">
          {t.finder.searchLabel}
        </label>
        <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute bottom-[15px] left-4 size-[18px] text-navy/50" />
        <input
          id={`${idPrefix}-q`}
          type="search"
          value={f.q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.finder.searchPlaceholder}
          className="input pl-11"
          autoComplete="off"
        />
      </div>
      {groups.map((g) => (
        <fieldset key={g.key}>
          <legend className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-navy/70">{g.title}</legend>
          <div className="mt-3 space-y-0.5">
            {g.options.map((o) => {
              const id = `${idPrefix}-${g.key}-${o.value}`;
              const checked = f[g.key].includes(o.value);
              return (
                <label
                  key={o.value}
                  htmlFor={id}
                  className={cn(
                    "-mx-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 text-[0.95rem] text-navy transition-colors hover:bg-lavender-soft",
                    checked && "bg-lavender-soft",
                  )}
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(g.key, o.value)}
                    className="size-[18px] shrink-0 rounded-[5px] accent-[#101061]"
                  />
                  <span className="flex-1">{o.label}</span>
                  <span className="text-sm tabular-nums text-muted">{o.count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div>
        <p className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-navy/70">{t.catalogue.campus}</p>
        <p className="mt-3 text-[0.95rem] text-navy">Casablanca</p>
      </div>
    </div>
  );

  const compared = compare.map((s) => programs.find((p) => p.slug === s)).filter(Boolean) as Program[];

  return (
    <div className="container-site pb-28">
      <div className="grid gap-10 lg:grid-cols-[280px_1fr] lg:gap-14">
        {/* Desktop sidebar */}
        <aside aria-label={t.catalogue.filters} className="hidden lg:block">
          <div className="sticky top-32 max-h-[calc(100dvh-9rem)] overflow-y-auto pb-8 pr-2">{filterPanel("desk")}</div>
        </aside>

        <div>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-line pb-5">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className={buttonClass("secondary", "sm", "lg:hidden")}
              aria-haspopup="dialog"
            >
              <SlidersHorizontal aria-hidden className="size-4" strokeWidth={1.75} />
              {t.catalogue.showFilters}
              {count > 0 && <span className="grid size-5 place-items-center rounded-full bg-navy text-[0.7rem] text-white">{count}</span>}
            </button>
            <p aria-live="polite" className="text-[0.95rem] font-medium text-navy">
              {t.finder.results(results.length)}
            </p>
            {count > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label={t.catalogue.filters}>
                {(Object.keys(emptyFilters) as (keyof ProgramFilters)[])
                  .filter((k): k is ListKey => k !== "q")
                  .flatMap((k) =>
                    f[k].map((v) => (
                      <li key={`${k}-${v}`}>
                        <button
                          type="button"
                          onClick={() => toggle(k, v)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-lavender px-3 text-sm text-navy transition-colors hover:bg-[#e2dbfa]"
                          aria-label={`${t.catalogue.remove} : ${labelFor(k, v)}`}
                        >
                          {labelFor(k, v)}
                          <X aria-hidden className="size-3.5" strokeWidth={2} />
                        </button>
                      </li>
                    )),
                  )}
                <li>
                  <button type="button" onClick={reset} className="h-8 px-2 text-sm text-muted underline-offset-4 hover:text-navy hover:underline">
                    {t.finder.reset}
                  </button>
                </li>
              </ul>
            )}
          </div>

          {/* Results */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={filtersToQuery(f) || "all"}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionTokens.fast, ease: motionTokens.ease }}
              className="mt-8"
            >
              {results.length === 0 ? (
                <div className="grid min-h-[320px] place-items-center rounded-[24px] border border-dashed border-line-strong p-10 text-center">
                  <div>
                    <p className="text-lg font-medium text-navy">{t.finder.emptyTitle}</p>
                    <p className="mt-2 text-muted">{t.finder.emptyText}</p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <Button type="button" variant="secondary" size="sm" onClick={reset}>
                        {t.finder.reset}
                      </Button>
                      <Link href={localePath(lang, "/contact#rendez-vous")} className={buttonClass("ghost", "sm")}>
                        {t.common.talkToAdvisor}
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {results.map((p) => {
                    const inCompare = compare.includes(p.slug);
                    return (
                      <li key={p.slug}>
                        <ProgramCard program={p} lang={lang} className={cn(inCompare && "border-navy/40 ring-1 ring-lavender")}>
                          <label className="relative z-10 -mb-2 mt-5 inline-flex min-h-10 w-fit cursor-pointer items-center gap-2.5 border-t border-line pt-4 text-sm text-navy/80">
                            <input
                              type="checkbox"
                              checked={inCompare}
                              onChange={() => toggleCompare(p.slug)}
                              className="size-4 accent-[#101061]"
                              aria-label={`${t.catalogue.compare} — ${loc(p.title, lang)}`}
                            />
                            {t.catalogue.compare}
                          </label>
                        </ProgramCard>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Compare tray */}
      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
            className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[900] mx-auto flex max-w-xl items-center gap-2 rounded-full border border-white/70 bg-[rgba(237,232,252,0.85)] p-2 pl-5 shadow-[0_16px_40px_-16px_rgba(16,16,97,0.3)] backdrop-blur-xl"
            role="region"
            aria-label={t.catalogue.compareTitle}
          >
            <p className="min-w-0 flex-1 truncate text-sm text-navy">
              {compared.map((p) => cycleAbbr[p.cycle]).join(" · ")}
            </p>
            <button type="button" onClick={clearCompare} className="h-10 rounded-full px-3 text-sm text-navy/70 hover:text-navy">
              {t.catalogue.compareClear}
            </button>
            <Button type="button" variant="navy" size="sm" onClick={openCompare} disabled={compare.length < 2}>
              {t.catalogue.compareSelected(compare.length)}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <p role="status" aria-live="polite" className="sr-only">
        {notice}
      </p>
      {notice && (
        <div className="fixed inset-x-0 bottom-24 z-[901] mx-auto w-fit rounded-full bg-navy px-5 py-2.5 text-sm text-white shadow-lg">
          {notice}
        </div>
      )}

      {/* Mobile filter drawer */}
      <Dialog open={drawer} onClose={() => setDrawer(false)} title={t.catalogue.filters} closeLabel={t.common.close} variant="sheet">
        <div className="px-6 pb-4 pt-4">{filterPanel("mob")}</div>
        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-white p-4">
          <Button type="button" variant="secondary" onClick={reset} className="flex-1">
            {t.finder.reset}
          </Button>
          <Button type="button" variant="navy" onClick={() => setDrawer(false)} className="flex-[1.4]">
            {t.catalogue.applyFilters} ({results.length})
          </Button>
        </div>
      </Dialog>

      {/* Comparison */}
      <Dialog open={compareOpen} onClose={() => setCompareOpen(false)} title={t.catalogue.compareTitle} closeLabel={t.common.close} variant="sheet">
        <ProgramComparison lang={lang} programs={compared} cycleNames={cycleNames} onRemove={toggleCompare} />
      </Dialog>
    </div>
  );
}
