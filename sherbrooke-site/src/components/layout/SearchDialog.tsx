"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { track } from "@/lib/analytics/client";
import { cn, normalize } from "@/lib/utils";
import type { SearchEntry } from "./nav-types";

export function SearchDialog({
  open,
  onClose,
  lang,
  index,
}: {
  open: boolean;
  onClose: () => void;
  lang: Locale;
  index: SearchEntry[];
}) {
  const t = getDictionary(lang);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const tracked = useRef<string>("");

  const results = useMemo(() => {
    const n = normalize(q);
    if (!n) return index.filter((e) => e.kind === "page").slice(0, 6);
    const terms = n.split(/\s+/);
    return index
      .filter((e) => {
        const hay = normalize(`${e.title} ${e.meta ?? ""} ${e.keywords ?? ""}`);
        return terms.every((term) => hay.includes(term));
      })
      .slice(0, 10);
  }, [q, index]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  // Debounced, PII-free search analytics.
  useEffect(() => {
    const n = normalize(q);
    if (n.length < 2 || tracked.current === n) return;
    const id = window.setTimeout(() => {
      tracked.current = n;
      track("program_search", { query: n.slice(0, 60), results: results.length, surface: "search" });
    }, 700);
    return () => window.clearTimeout(id);
  }, [q, results.length]);

  // Display order (programs first) is also the keyboard order.
  const programs = results.filter((r) => r.kind === "program");
  const pages = results.filter((r) => r.kind === "page");
  const ordered = [...programs, ...pages];

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, ordered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && ordered[active]) {
      e.preventDefault();
      router.push(ordered[active].href);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={t.search.title} closeLabel={t.common.close} hideTitle>
      <div className="flex items-center gap-3 border-b border-line px-6 py-4 pr-16">
        <Search aria-hidden strokeWidth={1.75} className="size-5 text-navy/60" />
        <input
          data-autofocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t.search.placeholder}
          aria-label={t.search.title}
          role="combobox"
          aria-expanded="true"
          aria-controls="site-search-results"
          aria-activedescendant={ordered[active] ? `sr-${active}` : undefined}
          className="h-12 w-full bg-transparent text-lg text-navy outline-none placeholder:text-[#8a8c99]"
        />
      </div>
      <div id="site-search-results" role="listbox" aria-label={t.search.title} className="max-h-[55vh] overflow-y-auto p-3">
        {ordered.length === 0 && <p className="px-3 py-8 text-center text-muted">{t.search.empty}</p>}
        {[
          { label: t.search.programs, items: programs, offset: 0 },
          { label: t.search.pages, items: pages, offset: programs.length },
        ].map(
          (section) =>
            section.items.length > 0 && (
              <div key={section.label} className="mb-2">
                <p className="px-3 pb-1 pt-2 text-[0.72rem] font-medium uppercase tracking-[0.14em] text-muted">{section.label}</p>
                <ul>
                  {section.items.map((r, i) => {
                    const idx = section.offset + i;
                    return (
                      <li key={r.href} id={`sr-${idx}`} role="option" aria-selected={idx === active}>
                        <Link
                          href={r.href}
                          onClick={onClose}
                          onMouseMove={() => idx !== active && setActive(idx)}
                          tabIndex={-1}
                          className={cn(
                            "flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition-colors",
                            idx === active && "bg-lavender-soft",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-navy">{r.title}</span>
                            {r.meta && <span className="block truncate text-sm text-muted">{r.meta}</span>}
                          </span>
                          <ArrowUpRight aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-navy/50" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ),
        )}
      </div>
      <p className="border-t border-line px-6 py-3 text-xs text-muted">{t.search.hint}</p>
    </Dialog>
  );
}
