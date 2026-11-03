"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { NavProgramGroup } from "./nav-types";

type DropItem = { label: string; desc: string; href: string };

export function MobileNavigation({
  id,
  open,
  onClose,
  lang,
  groups,
  dropdowns,
  switchHref,
  otherLang,
  onSearch,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  lang: Locale;
  groups: NavProgramGroup[];
  dropdowns: Record<"school" | "admissions", DropItem[]>;
  switchHref: string;
  otherLang: Locale;
  onSearch: () => void;
}) {
  const t = getDictionary(lang);
  const reduce = useReducedMotion();
  const [section, setSection] = useState<string | null>("programs");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const href = (p: string) => localePath(lang, p);
  const row =
    "flex min-h-14 w-full items-center justify-between rounded-2xl px-4 text-[1.08rem] font-medium tracking-[-0.015em] text-navy transition-colors active:bg-lavender";

  const group = (key: string, label: string, body: React.ReactNode) => (
    <li>
      <button
        type="button"
        className={row}
        aria-expanded={section === key}
        aria-controls={`${id}-${key}`}
        onClick={() => setSection((s) => (s === key ? null : key))}
      >
        {label}
        <ChevronDown aria-hidden strokeWidth={1.75} className={cn("size-4 transition-transform", section === key && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {section === key && (
          <motion.div
            id={`${id}-${key}`}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
            className="overflow-hidden"
          >
            <div className="px-2 pb-3">{body}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );

  const sub = (items: DropItem[]) => (
    <ul className="space-y-0.5">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} onClick={onClose} className="flex min-h-12 flex-col justify-center rounded-xl px-3 py-2 active:bg-lavender-soft">
            <span className="text-[0.98rem] text-navy">{i.label}</span>
            <span className="text-[0.82rem] text-muted">{i.desc}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id={id}
          ref={panel}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
          className="fixed inset-x-3 bottom-3 top-[92px] z-[999] flex flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/95 shadow-[0_30px_80px_-30px_rgba(16,16,97,0.35)] backdrop-blur-xl lg:hidden"
        >
          <nav aria-label={t.common.menu} className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
            <button
              type="button"
              onClick={onSearch}
              className="mb-3 flex h-12 w-full items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 text-left text-muted"
            >
              <Search aria-hidden className="size-[18px] text-navy/60" strokeWidth={1.75} />
              {t.search.placeholder}
            </button>
            <ul className="space-y-1">
              {group(
                "programs",
                t.nav.programs,
                <div className="space-y-4 pt-1">
                  {groups.map((g) => (
                    <div key={g.cycle}>
                      <Link href={g.href} onClick={onClose} className="flex min-h-11 items-center gap-2 px-3">
                        <span className="text-[0.72rem] font-medium uppercase tracking-[0.16em] text-red">{g.abbr}</span>
                        <span className="text-[0.92rem] text-muted">{g.name}</span>
                      </Link>
                      <ul>
                        {g.programs.map((p) => (
                          <li key={p.slug}>
                            <Link
                              href={p.href}
                              onClick={onClose}
                              className="flex min-h-11 items-center rounded-xl px-3 text-[0.98rem] text-navy active:bg-lavender-soft"
                            >
                              {p.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <Link href={href("/formations")} onClick={onClose} className={buttonClass("secondary", "md", "w-full")}>
                    {t.nav.megaAll}
                  </Link>
                </div>,
              )}
              <li>
                <Link href={href("/diplomes-parcours")} onClick={onClose} className={row}>
                  {t.nav.pathways}
                </Link>
              </li>
              <li>
                <Link href={href("/vie-etudiante")} onClick={onClose} className={row}>
                  {t.nav.studentLife}
                </Link>
              </li>
              {group("admissions", t.nav.admissions, sub(dropdowns.admissions))}
              {group("school", t.nav.school, sub(dropdowns.school))}
            </ul>
          </nav>
          <div className="flex items-center gap-3 border-t border-line bg-lavender-soft/70 p-4">
            <Link href={switchHref} hrefLang={otherLang} lang={otherLang} onClick={onClose} className={buttonClass("ghost", "md", "px-4")}>
              {t.common.switchTo}
            </Link>
            <Link href={href("/contact#rendez-vous")} onClick={onClose} className={buttonClass("secondary", "md", "flex-1 px-3")}>
              {t.common.bookAppointment}
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
