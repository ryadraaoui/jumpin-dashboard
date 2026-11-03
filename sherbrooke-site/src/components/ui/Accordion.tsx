"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type AccordionItem = { id: string; title: ReactNode; content: ReactNode; meta?: ReactNode };

export function Accordion({
  items,
  defaultOpen = [],
  className,
  headingLevel = 3,
}: {
  items: AccordionItem[];
  defaultOpen?: string[];
  className?: string;
  headingLevel?: 2 | 3 | 4;
}) {
  const [open, setOpen] = useState<Set<string>>(new Set(defaultOpen));
  const reduce = useReducedMotion();
  const uid = useId();
  const H = `h${headingLevel}` as "h3";

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={cn("divide-y divide-line border-y border-line", className)}>
      {items.map((item) => {
        const isOpen = open.has(item.id);
        const btnId = `${uid}-${item.id}-btn`;
        const panelId = `${uid}-${item.id}-panel`;
        return (
          <div key={item.id}>
            <H className="m-0">
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-6 py-5 text-left text-[1.05rem] font-medium tracking-[-0.01em] text-navy transition-colors hover:text-navy/80"
              >
                <span className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <span>{item.title}</span>
                  {item.meta && <span className="text-sm font-normal text-muted">{item.meta}</span>}
                </span>
                <Plus
                  aria-hidden
                  strokeWidth={1.5}
                  className={cn("size-5 shrink-0 transition-transform duration-300", isOpen && "rotate-45")}
                />
              </button>
            </H>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
                  className="overflow-hidden"
                >
                  <div className="pb-6 pr-10 text-[0.98rem] leading-relaxed text-muted">{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
