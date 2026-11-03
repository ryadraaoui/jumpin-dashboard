import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";

/** Two-column editorial composition with hairline dividers — no icon wall. */
export function WhySherbrooke({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  return (
    <section aria-labelledby="why-title" className="section border-t border-line">
      <div className="container-site grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
        <div className="reveal lg:sticky lg:top-36 lg:self-start">
          <p className="t-eyebrow flex items-center gap-2.5">
            <span aria-hidden className="h-px w-6 bg-red" />
            {t.home.whyEyebrow}
          </p>
          <h2 id="why-title" className="t-h1 mt-5">
            {t.home.whyTitle}
          </h2>
          <p className="t-lead mt-6 max-w-md">{t.home.whyLead}</p>
          <Link href={localePath(lang, "/pourquoi-sherbrooke")} className="group mt-8 inline-flex items-center gap-2 font-medium text-navy">
            {t.common.learnMore}
            <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
          </Link>
        </div>
        <ol className="border-t border-line">
          {t.why.items.map((item, i) => (
            <li
              key={item.title}
              className="reveal group grid grid-cols-[3rem_1fr] gap-4 border-b border-line py-8 sm:grid-cols-[4.5rem_1fr] sm:py-10"
              style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}
            >
              <span className="pt-1 font-serif text-[1.6rem] leading-none text-navy/35 transition-colors duration-300 group-hover:text-red">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="t-h3">{item.title}</h3>
                <p className="mt-3 max-w-lg text-[1.02rem] leading-relaxed text-muted">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
