import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProgramCard } from "@/components/programs/ProgramCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import type { Program } from "@/content/types";

export function FeaturedPrograms({ lang, programs }: { lang: Locale; programs: Program[] }) {
  const t = getDictionary(lang);
  if (!programs.length) return null;
  return (
    <section aria-labelledby="featured" className="section">
      <div className="container-site">
        <SectionHeading
          id="featured"
          eyebrow={t.home.featuredEyebrow}
          title={t.home.featuredTitle}
          action={
            <Link href={localePath(lang, "/formations")} className="group inline-flex items-center gap-2 font-medium text-navy">
              {t.common.allPrograms}
              <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
            </Link>
          }
        />
        <ul className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {programs.map((p, i) => (
            <li key={p.slug} className="reveal" style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
              <ProgramCard program={p} lang={lang} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
