"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Accessible modal: focus trap, Escape to close, scroll lock,
 * focus restored to the trigger on close.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  closeLabel,
  variant = "center",
  className,
  hideTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  closeLabel: string;
  variant?: "center" | "sheet" | "fullscreen";
  className?: string;
  hideTitle?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    // The panel is mounted in the same commit, so focus synchronously:
    // keystrokes typed right after opening (e.g. ⌘K then typing) are not lost.
    const first =
      panel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      panel.current?.querySelector<HTMLElement>('input, button, [href], select, textarea, [tabindex]:not([tabindex="-1"])');
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && panel.current) {
        const f = Array.from(
          panel.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  const positions = {
    center: "items-start justify-center px-4 pt-[12vh]",
    sheet: "items-end justify-center sm:items-center sm:px-4",
    fullscreen: "items-center justify-center",
  };
  const panels = {
    center: "w-full max-w-2xl rounded-[24px]",
    sheet: "max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] sm:max-w-3xl sm:rounded-[28px]",
    fullscreen: "h-full w-full bg-[#0b0b2e]",
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn("fixed inset-0 z-[1100] flex", positions[variant])}>
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-[#0b0b2e]/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.fast }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: variant === "sheet" ? 24 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: variant === "sheet" ? 24 : 6 }}
            transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
            className={cn(
              "relative bg-white shadow-[0_30px_80px_-20px_rgba(16,16,97,0.25)]",
              panels[variant],
              className,
            )}
          >
            <div className={cn("flex items-center justify-between gap-4 px-6 pt-5", hideTitle && "sr-only")}>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-navy">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className={cn(
                "absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full transition-colors",
                variant === "fullscreen" ? "bg-white/10 text-white hover:bg-white/20" : "text-navy hover:bg-lavender-soft",
              )}
            >
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
