"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ProgramCard } from "@/components/programs/ProgramCard";
import { buttonClass } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { domains, formats } from "@/content/taxonomy";
import { loc, type Program } from "@/content/types";
import { track } from "@/lib/analytics/client";
import { motionTokens } from "@/lib/motion";
import { emptyFilters, filterPrograms, filtersToQuery, type ProgramFilters } from "@/lib/programs/filter";
import { cn } from "@/lib/utils";

type CycleOption = { id: string; abbr: string };

export function ProgramFinder({ lang, programs, cycles }: { lang: Locale; programs: Program[]; cycles: CycleOption[] }) {
  const t = getDictionary(lang);
  const router = useRouter();
  const reduce = useReducedMotion();
  const [isPending, startTransition] = useTransition();
  const [f, setF] = useState<ProgramFilters>(emptyFilters);
  const [hydrated, setHydrated] = useState(false);
  const lastTracked = useRef("");

  // Read ?cycle= from the URL (keeps the homepage statically rendered).
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(window.location.search);
      const cycle = p.get("cycle");
      setF((prev) => ({ ...prev, cycle: cycle && cycles.some((c) => c.id === cycle) ? [cycle] : [] }));
    };
    read();
    setHydrated(true);
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [cycles]);

  const update = (patch: Partial<ProgramFilters>, syncUrl = false) => {
    startTransition(() => setF((prev) => ({ ...prev, ...patch })));
    if (syncUrl) {
      const url = new URL(window.location.href);
      const c = patch.cycle?.[0];
      if (c) url.searchParams.set("cycle", c);
      else url.searchParams.delete("cycle");
      window.history.replaceState(window.history.state, "", url);
    }
  };

  const results = useMemo(() => filterPrograms(programs, f, lang), [programs, f, lang]);
  const activeCycle = f.cycle[0] ?? "";
  const queryString = filtersToQuery(f);

  useEffect(() => {
    if (!hydrated) return;
    const key = queryString;
    if (!key || key === lastTracked.current) return;
    const id = window.setTimeout(() => {
      lastTracked.current = key;
      track("program_search", {
        query: f.q.trim().slice(0, 60) || undefined,
        cycle: f.cycle[0],
        domain: f.domain[0],
        format: f.format[0],
        results: results.length,
        surface: "home",
      });
    }, 800);
    return () => window.clearTimeout(id);
  }, [queryString, results.length, hydrated, f]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(localePath(lang, `/formations${queryString}`));
  };

  const pills: CycleOption[] = [{ id: "", abbr: t.finder.any }, ...cycles];
  const usedDomains = Array.from(new Set(programs.map((p) => p.domain)));
  const usedFormats = Array.from(new Set(programs.map((p) => p.facts.format).filter(Boolean))) as (keyof typeof formats)[];

  return (
    <section aria-labelledby="finder-title" className="section pb-0">
      <div className="container-site">
        <div className="reveal max-w-3xl">
          <h2 id="finder-title" className="t-h2">
            {t.home.finderTitle}
          </h2>
          <p className="t-lead mt-4">{t.home.finderLead}</p>
        </div>

        <form
          role="search"
          onSubmit={onSubmit}
          className="reveal mt-10 grid gap-3 rounded-[24px] border border-line bg-surface-2 p-3 sm:p-4 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]"
          style={{ ["--reveal-delay" as string]: "80ms" }}
        >
          <div className="relative md:col-span-2 lg:col-span-1">
            <label htmlFor="finder-q" className="sr-only">
              {t.finder.searchLabel}
            </label>
            <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-navy/50" />
            <input
              id="finder-q"
              type="search"
              className="input pl-11"
              placeholder={t.finder.searchPlaceholder}
              value={f.q}
              onChange={(e) => update({ q: e.target.value })}
              autoComplete="off"
            />
          </div>
          <Select
            id="finder-cycle"
            label={t.finder.cycle}
            any={t.finder.any}
            value={activeCycle}
            onChange={(v) => update({ cycle: v ? [v] : [] }, true)}
            options={cycles.map((c) => ({ value: c.id, label: c.abbr }))}
          />
          <Select
            id="finder-domain"
            label={t.finder.domain}
            any={t.finder.any}
            value={f.domain[0] ?? ""}
            onChange={(v) => update({ domain: v ? [v] : [] })}
            options={usedDomains.map((d) => ({ value: d, label: loc(domains[d], lang) }))}
          />
          <Select
            id="finder-format"
            label={t.finder.format}
            any={t.finder.any}
            value={f.format[0] ?? ""}
            onChange={(v) => update({ format: v ? [v] : [] })}
            options={usedFormats.map((d) => ({ value: d, label: loc(formats[d], lang) }))}
          />
          <button type="submit" className={buttonClass("navy", "md", "h-12 md:col-span-2 lg:col-span-1")}>
            {t.finder.submit}
          </button>
        </form>

        {/* Cycle pills */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label={t.finder.cycle} className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
            {pills.map((p) => {
              const active = activeCycle === p.id;
              return (
                <button
                  key={p.id || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ cycle: p.id ? [p.id] : [] }, true)}
                  className={cn(
                    "relative h-11 shrink-0 rounded-full px-5 text-[0.95rem] font-medium transition-colors duration-200",
                    active ? "text-navy" : "text-navy/60 hover:bg-lavender-soft hover:text-navy",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="finder-pill"
                      transition={reduce ? { duration: 0 } : { duration: motionTokens.normal, ease: motionTokens.ease }}
                      className="absolute inset-0 rounded-full bg-lavender"
                    >
                      <span className="absolute bottom-[7px] left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full bg-red" />
                    </motion.span>
                  )}
                  <span className="relative">{p.abbr}</span>
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className={cn("text-sm text-muted transition-opacity", isPending && "opacity-50")}>
            {t.finder.results(results.length)}
          </p>
        </div>

        <div className="relative mt-6 min-h-[300px]" aria-busy={isPending}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={queryString || "all"}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: motionTokens.fast, ease: motionTokens.ease }}
            >
              {results.length === 0 ? (
                <div className="grid min-h-[260px] place-items-center rounded-[24px] border border-dashed border-line-strong p-10 text-center">
                  <div>
                    <p className="text-lg font-medium text-navy">{t.finder.emptyTitle}</p>
                    <p className="mt-2 text-muted">{t.finder.emptyText}</p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button type="button" onClick={() => update({ ...emptyFilters }, true)} className={buttonClass("secondary", "sm")}>
                        {t.finder.reset}
                      </button>
                      <Link href={localePath(lang, "/contact#rendez-vous")} className={buttonClass("ghost", "sm")}>
                        {t.common.talkToAdvisor}
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.slice(0, 3).map((p) => (
                    <li key={p.slug}>
                      <ProgramCard program={p} lang={lang} />
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {results.length > 0 && (
          <div className="mt-8">
            <Link
              href={localePath(lang, `/formations${queryString}`)}
              className="group inline-flex items-center gap-2 text-[0.98rem] font-medium text-navy"
            >
              {results.length > 3 ? `${t.finder.seeAll} (${results.length})` : t.common.allPrograms}
              <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function Select({
  id,
  label,
  any,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  any: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">
          {label} — {any}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
