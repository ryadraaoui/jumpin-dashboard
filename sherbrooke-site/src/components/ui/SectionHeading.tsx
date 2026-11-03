import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  lead,
  as: Tag = "h2",
  align = "left",
  className,
  action,
  id,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  as?: "h1" | "h2";
  align?: "left" | "center";
  className?: string;
  action?: ReactNode;
  /** id of the heading element — pass it when a section uses aria-labelledby. */
  id?: string;
}) {
  return (
    <div
      className={cn(
        "reveal flex flex-col gap-5",
        align === "center" && "items-center text-center",
        Boolean(action) && "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("flex max-w-3xl flex-col gap-4", align === "center" && "items-center")}>
        {eyebrow && (
          <p className="t-eyebrow flex items-center gap-2.5">
            <span aria-hidden className="h-px w-6 bg-red" />
            {eyebrow}
          </p>
        )}
        <Tag id={id} className={Tag === "h1" ? "t-h1" : "t-h2"}>{title}</Tag>
        {lead && <p className="t-lead max-w-2xl">{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
