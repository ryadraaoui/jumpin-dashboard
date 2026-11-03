"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc, type Service } from "@/content/types";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Six student services. Summary always visible; details expand in place.
 * Opens automatically when reached via #anchor (e.g. from the homepage).
 */
export function ServiceGrid({ lang, services }: { lang: Locale; services: Service[] }) {
  const t = getDictionary(lang);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      if (services.some((s) => s.id === id)) setOpen(id);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [services]);

  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {services.map((s) => {
        const isOpen = open === s.id;
        const panel = `svc-${s.id}-panel`;
        return (
          <li
            key={s.id}
            id={s.id}
            className={cn(
              "scroll-mt-32 rounded-[24px] border bg-white transition-[border-color,box-shadow] duration-300",
              isOpen ? "border-[#cfc4f5] shadow-[0_0_0_4px_rgba(237,232,252,0.9)]" : "border-line hover:border-line-strong",
            )}
          >
            <div className="flex h-full flex-col p-7 sm:p-8">
              <span className="font-serif text-[2.6rem] leading-none text-navy">{s.number}</span>
              <h2 className="mt-7 text-[1.25rem] font-semibold tracking-[-0.02em] text-navy">{loc(s.title, lang)}</h2>
              <p className="mt-3 text-[1rem] leading-relaxed text-muted">{loc(s.summary, lang)}</p>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panel}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
                    className="overflow-hidden"
                  >
                    <div className="mt-6 border-t border-line pt-6">
                      <ul className="space-y-2.5">
                        {s.details.map((d) => (
                          <li key={d.fr} className="flex gap-3 text-[0.97rem] leading-relaxed text-[#3b3d52]">
                            <span aria-hidden className="mt-[0.75em] h-px w-3 shrink-0 bg-navy/40" />
                            {loc(d, lang)}
                          </li>
                        ))}
                      </ul>
                      <dl className="mt-6 space-y-3 text-[0.93rem]">
                        <div>
                          <dt className="font-medium text-navy">{t.life.how}</dt>
                          <dd className="mt-0.5 text-muted">{loc(s.howTo, lang)}</dd>
                        </div>
                        {"hours" in s && (
                          <div>
                            <dt className="font-medium text-navy">{t.life.hours}</dt>
                            <dd className="mt-0.5 text-muted">{s.hours ? loc(s.hours, lang) : <i>{t.life.hoursPending}</i>}</dd>
                          </div>
                        )}
                      </dl>
                      {s.contact && (
                        <Link
                          href={localePath(lang, s.contact.href)}
                          className="group mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-navy"
                        >
                          {loc(s.contact.label, lang)}
                          <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : s.id)}
                className="mt-auto flex min-h-11 items-center gap-2 self-start pt-6 text-[0.92rem] font-medium text-navy"
              >
                <Plus aria-hidden strokeWidth={1.75} className={cn("size-4 transition-transform duration-300", isOpen && "rotate-45")} />
                {isOpen ? t.life.collapse : t.life.expand}
                <span className="sr-only"> — {loc(s.title, lang)}</span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
