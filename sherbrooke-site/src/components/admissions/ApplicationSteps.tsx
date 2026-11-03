"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Interactive four-step admissions timeline (all text visible without JS). */
export function ApplicationSteps({ steps }: { steps: { title: string; text: string }[] }) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  return (
    <ol className="relative grid gap-4 md:grid-cols-4 md:gap-0">
      <div aria-hidden className="absolute left-0 right-0 top-[22px] hidden h-[2px] bg-lavender md:block">
        <motion.div
          className="h-full origin-left bg-gradient-to-r from-navy to-red"
          animate={{ scaleX: (active + 1) / steps.length }}
          initial={false}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: motionTokens.ease }}
        />
      </div>
      {steps.map((s, i) => (
        <li key={s.title} className="relative md:pr-8">
          <button
            type="button"
            onClick={() => setActive(i)}
            onPointerEnter={() => window.matchMedia("(hover: hover)").matches && setActive(i)}
            onFocus={() => setActive(i)}
            aria-pressed={i === active}
            className="group flex w-full gap-4 rounded-[20px] p-4 text-left transition-colors md:flex-col md:p-0"
          >
            <span
              className={cn(
                "relative z-10 grid size-11 shrink-0 place-items-center rounded-full border text-[0.85rem] font-semibold tabular-nums transition-all duration-300",
                i <= active ? "border-navy bg-navy text-white" : "border-line-strong bg-white text-navy",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={cn("block rounded-[18px] transition-colors md:mt-5 md:p-5 md:-ml-5", i === active && "md:bg-lavender-soft")}>
              <span className="block text-[1.1rem] font-semibold tracking-[-0.02em] text-navy">{s.title}</span>
              <span className="mt-2 block text-[0.95rem] leading-relaxed text-muted">{s.text}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
