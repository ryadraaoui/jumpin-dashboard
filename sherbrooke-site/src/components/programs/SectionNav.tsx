"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Sticky in-page navigation; the active section is tracked with IntersectionObserver. */
export function SectionNav({ sections, label }: { sections: { id: string; label: string }[]; label: string }) {
  const [active, setActive] = useState(sections[0]?.id);
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.boundingClientRect.top);
          else visible.delete(e.target.id);
        }
        if (visible.size) {
          const first = sections.find((s) => visible.has(s.id));
          if (first) setActive(first.id);
        }
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);

  // Keep the active tab visible in the horizontal scroller (mobile).
  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (el && scroller.current) {
      const s = scroller.current;
      const left = el.offsetLeft - s.clientWidth / 2 + el.clientWidth / 2;
      s.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    }
  }, [active, reduce]);

  return (
    <nav aria-label={label} className="sticky top-[84px] z-30 border-y border-line bg-white/90 backdrop-blur-xl lg:top-[96px]">
      <ul ref={scroller} className="no-scrollbar container-site flex gap-1 overflow-x-auto py-2">
        {sections.map((s) => (
          <li key={s.id} data-id={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "location" : undefined}
              className={cn(
                "relative flex h-10 items-center whitespace-nowrap rounded-full px-4 text-[0.9rem] font-medium transition-colors",
                active === s.id ? "text-navy" : "text-navy/55 hover:text-navy",
              )}
            >
              {active === s.id && (
                <motion.span
                  layoutId="section-pill"
                  className="absolute inset-0 rounded-full bg-lavender"
                  transition={reduce ? { duration: 0 } : { duration: motionTokens.normal, ease: motionTokens.ease }}
                />
              )}
              <span className="relative">{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
