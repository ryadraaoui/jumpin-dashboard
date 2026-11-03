import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Visible label for content that is not yet validated by the administration. */
export function ProvisionalBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-dashed border-navy/25 bg-white px-2.5 py-0.5 text-[0.72rem] font-medium tracking-wide text-navy/70",
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-red/70" />
      {label}
    </span>
  );
}

export function ProvisionalNote({ text, className }: { text: string; className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-dashed border-navy/20 bg-lavender-soft px-4 py-3 text-sm leading-relaxed text-navy/80",
        className,
      )}
    >
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      {text}
    </p>
  );
}

/** Renders a value or a clear "to be confirmed" marker — never an invented figure. */
export function Pending({ value, fallback }: { value: string | null | undefined; fallback: string }) {
  if (value) return <>{value}</>;
  return <span className="italic text-muted">{fallback}</span>;
}
