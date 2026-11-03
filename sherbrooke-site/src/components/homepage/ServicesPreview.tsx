import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc, type Service } from "@/content/types";

export function ServicesPreview({ lang, services }: { lang: Locale; services: Service[] }) {
  const t = getDictionary(lang);
  return (
    <section aria-labelledby="services-preview" className="section bg-surface-2">
      <div className="container-site">
        <SectionHeading
          id="services-preview"
          eyebrow={t.home.servicesEyebrow}
          title={t.home.servicesTitle}
          action={
            <Link href={localePath(lang, "/vie-etudiante")} className="group inline-flex items-center gap-2 font-medium text-navy">
              {t.home.servicesLink}
              <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
            </Link>
          }
        />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-[24px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.id} className="bg-white">
              <Link
                href={localePath(lang, `/vie-etudiante#${s.id}`)}
                className="group flex h-full flex-col p-7 transition-colors duration-200 hover:bg-lavender-soft"
              >
                <span className="font-serif text-[2rem] leading-none text-navy">{s.number}</span>
                <span className="mt-6 text-[1.08rem] font-semibold tracking-[-0.015em] text-navy">{loc(s.title, lang)}</span>
                <span className="mt-2 text-[0.95rem] leading-relaxed text-muted">{loc(s.summary, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
