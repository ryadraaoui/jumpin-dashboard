import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "navy";
type Size = "md" | "lg" | "sm";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out)] " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-offset-4";

const variants: Record<Variant, string> = {
  primary: "bg-red text-white hover:bg-red-hover shadow-[0_1px_0_rgba(255,255,255,0.25)_inset]",
  navy: "bg-navy text-white hover:bg-[#0a0a48]",
  secondary: "border border-line-strong bg-white text-navy hover:border-navy/40 hover:bg-lavender-soft",
  ghost: "text-navy hover:bg-lavender-soft",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[0.875rem]",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-7 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = { variant?: Variant; size?: Size; arrow?: boolean; children: ReactNode; className?: string };

export function ButtonLink({
  variant,
  size,
  arrow,
  children,
  className,
  ...props
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
      {arrow && (
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-[3px]" strokeWidth={1.75} />
      )}
    </Link>
  );
}

export function Button({ variant, size, arrow, children, className, ...props }: CommonProps & ComponentProps<"button">) {
  return (
    <button className={buttonClass(variant, size, className)} {...props}>
      {children}
      {arrow && (
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-[3px]" strokeWidth={1.75} />
      )}
    </button>
  );
}
