"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { track } from "@/lib/analytics/client";
import { motionTokens } from "@/lib/motion";

/** Compact sticky CTA bar on mobile, shown after the hero, hidden near the footer. */
export function MobileStickyCTA({
  applyHref,
  applyLabel,
  advisorHref,
  advisorLabel,
  slug,
}: {
  applyHref: string;
  applyLabel: string;
  advisorHref: string;
  advisorLabel: string;
  slug: string;
}) {
  const [show, setShow] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    const onScroll = () => {
      const nearBottom = window.innerHeight + window.scrollY > document.body.scrollHeight - 700;
      setShow(window.scrollY > 520 && !nearBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 80, opacity: 0 }}
          transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
          className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[800] flex gap-2 rounded-full border border-white/70 bg-[rgba(237,232,252,0.88)] p-1.5 shadow-[0_16px_40px_-16px_rgba(16,16,97,0.3)] backdrop-blur-xl lg:hidden"
        >
          <Link href={advisorHref} className={buttonClass("secondary", "sm", "h-11 flex-1 border-transparent px-3")}>
            {advisorLabel}
          </Link>
          <Link
            href={applyHref}
            onClick={() => track("cta_click", { cta: "apply", surface: `program_sticky:${slug}` })}
            className={buttonClass("primary", "sm", "h-11 flex-1 px-3")}
          >
            {applyLabel}
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
