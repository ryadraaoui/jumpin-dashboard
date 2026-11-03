import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Interior page header — generous whitespace, serif H1, CSS-only entrance. */
export function PageHeader({
  eyebrow,
  title,
  lead,
  crumbs,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  crumbs?: Crumb[];
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("pb-12 pt-32 sm:pt-36 lg:pb-16 lg:pt-44", className)}>
      <div className="container-site">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Fil d'Ariane" className="enter mb-8">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {c.href ? (
                    <Link href={c.href} className="transition-colors hover:text-navy">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-navy">
                      {c.label}
                    </span>
                  )}
                  {i < crumbs.length - 1 && <ChevronRight aria-hidden className="size-3.5 text-navy/30" strokeWidth={1.75} />}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && (
          <p className="t-eyebrow enter flex items-center gap-2.5" style={{ ["--d" as string]: "40ms" }}>
            <span aria-hidden className="h-px w-6 bg-red" />
            {eyebrow}
          </p>
        )}
        <h1 className="t-h1 enter mt-5 max-w-4xl" style={{ ["--d" as string]: "100ms" }}>
          {title}
        </h1>
        {lead && (
          <p className="t-lead enter mt-6 max-w-2xl" style={{ ["--d" as string]: "200ms" }}>
            {lead}
          </p>
        )}
        {children && (
          <div className="enter mt-9" style={{ ["--d" as string]: "300ms" }}>
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
