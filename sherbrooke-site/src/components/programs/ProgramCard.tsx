import Link from "next/link";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { ProvisionalBadge } from "@/components/ui/Provisional";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { domains, formats } from "@/content/taxonomy";
import { loc, type Program } from "@/content/types";
import { cn } from "@/lib/utils";

export const cycleAbbr: Record<Program["cycle"], string> = { daeu: "DAEU", aec: "AEC", bachelor: "Bachelor", master: "Master" };

/** Editorial program card. Pure presentational — safe in server and client trees. */
export function ProgramCard({
  program,
  lang,
  className,
  headingLevel = 3,
  children,
}: {
  program: Program;
  lang: Locale;
  className?: string;
  headingLevel?: 2 | 3;
  children?: React.ReactNode;
}) {
  const t = getDictionary(lang);
  const H = `h${headingLevel}` as "h3";
  const duration = program.facts.durationLabel ? loc(program.facts.durationLabel, lang) : t.common.toConfirm;
  const format = program.facts.format ? loc(formats[program.facts.format], lang) : t.common.toConfirm;

  return (
    <article className={cn("card card-link group relative flex h-full flex-col p-6 sm:p-7", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.14em] text-navy/70">
          <span className="text-red">{cycleAbbr[program.cycle]}</span>
          <span aria-hidden className="mx-2 text-navy/25">
            /
          </span>
          {loc(domains[program.domain], lang)}
        </p>
        {program.status === "provisional" && <ProvisionalBadge label={t.common.provisional} className="hidden sm:inline-flex" />}
      </div>
      <H className="mt-5 text-[1.32rem] font-semibold leading-[1.2] tracking-[-0.025em] text-navy">
        <Link href={localePath(lang, `/formations/${program.slug}`)} className="after:absolute after:inset-0 after:rounded-[inherit]">
          {loc(program.title, lang)}
        </Link>
      </H>
      <p className="mt-3 line-clamp-3 text-[0.97rem] leading-relaxed text-muted">{loc(program.summary, lang)}</p>
      <div className="mt-auto flex items-end justify-between gap-4 pt-7">
        <dl className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.86rem] text-navy/80">
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">{t.program.facts.duration}</dt>
            <Clock aria-hidden strokeWidth={1.5} className="size-3.5 text-navy/50" />
            <dd>{duration}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">{t.program.facts.format}</dt>
            <MapPin aria-hidden strokeWidth={1.5} className="size-3.5 text-navy/50" />
            <dd>
              Casablanca · {format}
            </dd>
          </div>
        </dl>
        <span aria-hidden className="card-arrow grid size-9 shrink-0 place-items-center rounded-full border border-line text-navy">
          <ArrowRight strokeWidth={1.5} className="size-4" />
        </span>
      </div>
      {children}
    </article>
  );
}
