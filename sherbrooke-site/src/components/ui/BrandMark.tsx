import Image from "next/image";
import { cn } from "@/lib/utils";
import type { BrandLogo } from "@/lib/brand";

/**
 * Official seal + name lockup. If the seal file has not been supplied,
 * we show a typographic lockup only — never an invented crest.
 */
export function BrandMark({
  logo,
  showName = true,
  tone = "navy",
  size = 44,
  className,
  nameClassName,
  compact = false,
}: {
  logo: BrandLogo;
  showName?: boolean;
  tone?: "navy" | "white";
  size?: number;
  className?: string;
  nameClassName?: string;
  /** Navbar usage: on phones the name wraps on two lines and the subtitle hides. */
  compact?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      {logo && (
        <Image
          src={logo.src}
          alt="Sceau de l'Académie de Sherbrooke"
          width={size}
          height={size}
          priority
          className="shrink-0 rounded-full"
          style={{ width: size, height: size }}
        />
      )}
      {(showName || !logo) && (
        <span className={cn("flex flex-col leading-none", nameClassName, tone === "white" ? "text-white" : "text-navy")}>
          <span
            className={cn(
              "font-serif tracking-[-0.01em]",
              compact ? "max-w-[6.5rem] text-[1.05rem] leading-[1.02] sm:max-w-none sm:text-[1.32rem] sm:leading-none" : "text-[1.32rem]",
            )}
          >
            Académie de Sherbrooke
          </span>
          <span
            className={cn(
              "mt-1 text-[0.62rem] font-medium uppercase tracking-[0.18em]",
              compact && "hidden sm:block",
              tone === "white" ? "text-white/70" : "text-navy/60",
            )}
          >
            Business &amp; Digital School
          </span>
        </span>
      )}
    </span>
  );
}
