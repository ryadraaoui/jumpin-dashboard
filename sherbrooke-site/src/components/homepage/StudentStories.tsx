import { SectionHeading } from "@/components/ui/SectionHeading";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { loc, type Testimonial } from "@/content/types";

/** Renders only when real, consented testimonials exist in the CMS. */
export function StudentStories({ lang, items }: { lang: Locale; items: Testimonial[] }) {
  if (!items.length) return null;
  const t = getDictionary(lang);
  return (
    <section className="section border-t border-line">
      <div className="container-site">
        <SectionHeading title={t.home.storiesTitle} />
        <ul className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <li key={s.id} className="reveal">
              <figure>
                <blockquote className="font-serif text-[1.6rem] leading-snug text-navy">“{loc(s.quote, lang)}”</blockquote>
                <figcaption className="mt-5 text-sm text-muted">
                  <span className="font-medium text-navy">{s.name}</span> — {loc(s.program, lang)}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
