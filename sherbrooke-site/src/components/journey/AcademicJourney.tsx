"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type JourneyStep = {
  id: string;
  abbr: string;
  name: string;
  short: string;
  long: string;
  cta: string;
  href: string;
};

/**
 * "Nos cycles de formation" — the site's signature storytelling component.
 *
 * - One semantic <ol>: horizontal on desktop, vertical on mobile.
 * - Reveal (title → line draw → milestones) runs once, on first view.
 *   Content is only hidden once JS has booted (html.js), so without JS
 *   every step and description is visible and readable.
 * - Desktop: hover/click/arrow keys select a milestone, the red highlight
 *   travels along the line and the detail panel updates.
 * - Mobile: scroll-linked vertical progress; the milestone at the centre
 *   of the viewport is highlighted. No horizontal scrolling.
 */
export function AcademicJourney({
  lang,
  steps,
  eyebrow,
  title,
  lead,
  headingLevel = 2,
  initial = 0,
}: {
  lang: Locale;
  steps: JourneyStep[];
  eyebrow: string;
  title: string;
  lead?: string;
  headingLevel?: 1 | 2;
  initial?: number;
}) {
  const t = getDictionary(lang);
  const reduce = useReducedMotion();
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [selected, setSelected] = useState(initial);
  const [inView, setInView] = useState(false);
  const [mobileActive, setMobileActive] = useState(0);
  const H = `h${headingLevel}` as "h2";
  const n = steps.length;

  // One-shot reveal trigger.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Mobile: highlight the milestone crossing the viewport centre.
  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>("[data-step]");
    if (!items?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setMobileActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);

  // Mobile: scroll-linked vertical line.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 65%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  const onKeyDown = (i: number) => (e: React.KeyboardEvent) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next >= 0) {
      e.preventDefault();
      setSelected(next);
      nodeRefs.current[next]?.focus();
    }
  };

  const selectOnHover = (i: number) => () => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setSelected(i);
  };

  const step = steps[selected];
  const progress = n > 1 ? selected / (n - 1) : 0;
  const lineTransition = reduce ? "none" : `transform ${motionTokens.lineDraw}s cubic-bezier(0.22,1,0.36,1) 250ms`;

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} data-inview={inView} className="journey section relative">
      <div className="container-site">
        <div className="journey-title max-w-3xl">
          <p className="t-eyebrow flex items-center gap-2.5">
            <span aria-hidden className="h-px w-6 bg-red" />
            {eyebrow}
          </p>
          <H id={`${uid}-title`} className={cn("mt-4", headingLevel === 1 ? "t-h1" : "t-h2")}>
            {title}
          </H>
          {lead && <p className="t-lead mt-5 max-w-2xl">{lead}</p>}
        </div>

        <div className="relative mt-14 lg:mt-20">
          {/* Desktop horizontal track (decorative) */}
          <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[34px] hidden h-[2px] lg:block">
            <div
              className="journey-line absolute inset-0 origin-left rounded-full bg-lavender"
              style={{ transition: lineTransition }}
            />
            <div
              className="absolute inset-y-0 left-0 origin-left rounded-full bg-gradient-to-r from-navy to-red"
              style={{
                width: "100%",
                transform: `scaleX(${inView || reduce ? progress : 0})`,
                transition: reduce ? "none" : "transform 520ms cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          </div>

          {/* Mobile vertical track (decorative) */}
          <div aria-hidden className="absolute bottom-6 left-[23px] top-6 w-[2px] lg:hidden">
            <div className="absolute inset-0 rounded-full bg-lavender" />
            <motion.div
              className="absolute inset-0 origin-top rounded-full bg-gradient-to-b from-navy to-red"
              style={{ scaleY: reduce ? 1 : scaleY }}
            />
          </div>

          <ol ref={listRef} className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {steps.map((s, i) => {
              const isSelected = i === selected;
              const isMobileActive = i === mobileActive;
              return (
                <li
                  key={s.id}
                  data-step={i}
                  className="journey-step relative flex gap-5 lg:flex-col lg:items-center lg:gap-0 lg:text-center"
                  style={{ transitionDelay: reduce ? "0ms" : `${300 + i * motionTokens.milestoneStagger * 1000}ms` }}
                >
                  <button
                    ref={(el) => {
                      nodeRefs.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    aria-controls={`${uid}-detail`}
                    onClick={() => setSelected(i)}
                    onPointerEnter={selectOnHover(i)}
                    onKeyDown={onKeyDown(i)}
                    aria-label={`${s.abbr} — ${s.name}`}
                    className={cn(
                      "relative z-10 grid size-12 shrink-0 place-items-center rounded-full border bg-white text-[0.8rem] font-semibold tabular-nums transition-all duration-300 ease-[var(--ease-out)] lg:size-[68px] lg:text-[0.95rem]",
                      // mobile state
                      isMobileActive ? "border-navy bg-navy text-white" : "border-line-strong text-navy",
                      // desktop state
                      isSelected
                        ? "lg:scale-[1.08] lg:border-red lg:bg-lavender-soft lg:text-navy lg:shadow-[0_0_0_6px_rgba(237,232,252,0.9)]"
                        : "lg:border-line-strong lg:bg-white lg:text-navy/70 lg:hover:border-navy/40",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </button>

                  <div
                    className={cn(
                      "min-w-0 flex-1 rounded-[20px] transition-colors duration-300 lg:mt-6 lg:w-full lg:px-5 lg:py-5",
                      isSelected && "lg:bg-lavender-soft",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[0.75rem] font-medium uppercase tracking-[0.16em] transition-colors",
                        isSelected ? "lg:text-red" : "lg:text-navy/60",
                        isMobileActive ? "text-red" : "text-navy/60",
                      )}
                    >
                      {s.abbr}
                    </p>
                    <h3 className="mt-1.5 text-[1.12rem] font-semibold leading-snug tracking-[-0.02em] text-navy">{s.name}</h3>
                    <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{s.short}</p>
                    {/* Mobile: full description inline (desktop uses the shared panel) */}
                    <div className="lg:hidden">
                      <p className={cn("mt-3 text-[0.95rem] leading-relaxed transition-colors", isMobileActive ? "text-navy" : "text-muted")}>
                        {s.long}
                      </p>
                      <Link href={s.href} className="group mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-navy">
                        {s.cta}
                        <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Desktop detail panel */}
        <div id={`${uid}-detail`} aria-live="polite" className="journey-detail mt-10 hidden lg:block">
          <div className="grid min-h-[176px] grid-cols-[1fr_auto] items-end gap-10 rounded-[24px] border border-line p-9">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
                className="max-w-2xl"
              >
                <p className="text-[0.78rem] font-medium uppercase tracking-[0.16em] text-red">{step.abbr}</p>
                <p className="mt-3 text-[1.35rem] leading-[1.45] tracking-[-0.02em] text-navy">{step.long}</p>
              </motion.div>
            </AnimatePresence>
            <Link
              href={step.href}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-navy px-6 text-[0.95rem] font-medium text-white transition-colors hover:bg-[#0a0a48]"
            >
              {step.cta}
              <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
            </Link>
          </div>
        </div>

        <p className="mt-8 text-sm text-muted lg:mt-6">{t.common.pathwaysNote}</p>
      </div>

      <style>{`
        html.js .journey .journey-title { opacity: 0; transform: translateY(16px); transition: opacity 350ms var(--ease-out), transform 350ms var(--ease-out); }
        html.js .journey .journey-step { opacity: 0; transform: translateY(14px); transition: opacity 500ms var(--ease-out), transform 500ms var(--ease-out); }
        html.js .journey .journey-line { transform: scaleX(0); }
        html.js .journey .journey-detail { opacity: 0; transition: opacity 500ms var(--ease-out) 900ms; }
        html.js .journey[data-inview="true"] .journey-title,
        html.js .journey[data-inview="true"] .journey-step { opacity: 1; transform: none; }
        html.js .journey[data-inview="true"] .journey-line { transform: scaleX(1); }
        html.js .journey[data-inview="true"] .journey-detail { opacity: 1; }
        @media (prefers-reduced-motion: reduce) {
          html.js .journey .journey-title, html.js .journey .journey-step, html.js .journey .journey-detail { opacity: 1; transform: none; }
          html.js .journey .journey-line { transform: none; }
        }
      `}</style>
    </section>
  );
}
