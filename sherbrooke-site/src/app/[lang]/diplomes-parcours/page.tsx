import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AcademicJourney } from "@/components/journey/AcademicJourney";
import { AdmissionsCTA } from "@/components/homepage/AdmissionsCTA";
import { ProvisionalBadge, ProvisionalNote } from "@/components/ui/Provisional";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { getCycles, getPrograms } from "@/lib/cms";
import { toJourneySteps } from "@/lib/journey";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/diplomes-parcours", t.nav.pathways, t.pathways.lead);
}

export default async function PathwaysPage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const [cycles, programs] = await Promise.all([getCycles(), getPrograms()]);
  const p = t.pathways;
  const tbc = <span className="italic text-muted">{t.common.toConfirm}</span>;

  return (
    <>
      <div className="pt-20 lg:pt-24">
        <AcademicJourney lang={lang} steps={toJourneySteps(cycles, lang)} eyebrow={p.eyebrow} title={p.title} lead={p.lead} headingLevel={1} />
      </div>

      <div className="container-site">
        <ProvisionalNote text={t.common.provisionalLong} />
      </div>

      {cycles.map((c, i) => {
        const list = programs.filter((pr) => pr.cycle === c.id);
        return (
          <section
            key={c.id}
            id={c.id}
            aria-labelledby={`${c.id}-h`}
            className="scroll-mt-28 border-b border-line py-20 last-of-type:border-b-0 lg:py-24"
          >
            <div className="container-site grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
              <div className="reveal">
                <p className="flex items-center gap-3">
                  <span className="font-serif text-[2.4rem] leading-none text-navy/30">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[0.8rem] font-medium uppercase tracking-[0.16em] text-red">{c.abbr}</span>
                </p>
                <h2 id={`${c.id}-h`} className="t-h2 mt-5">
                  {loc(c.name, lang)}
                </h2>
                <p className="t-lead mt-5">{loc(c.long, lang)}</p>
                {c.status === "provisional" && <ProvisionalBadge label={t.common.provisional} className="mt-6" />}
                {list.length > 0 && (
                  <div className="mt-8">
                    <ul className="space-y-1">
                      {list.map((pr) => (
                        <li key={pr.slug}>
                          <Link
                            href={localePath(lang, `/formations/${pr.slug}`)}
                            className="group -mx-3 flex items-center justify-between rounded-xl px-3 py-2.5 text-navy transition-colors hover:bg-lavender-soft"
                          >
                            {loc(pr.title, lang)}
                            <ArrowRight aria-hidden strokeWidth={1.5} className="size-4 text-navy/40 transition-transform group-hover:translate-x-[3px]" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <dl className="reveal divide-y divide-line border-y border-line">
                {[
                  [p.audience, loc(c.audience, lang)],
                  [p.requirements, c.requirements.map((r) => loc(r, lang)).join(" · ")],
                  [p.duration, c.duration ? loc(c.duration, lang) : null],
                  [p.qualification, loc(c.qualification, lang)],
                  [p.awarding, loc(c.awardingNote, lang)],
                  [p.pathways, loc(c.pathways, lang)],
                ].map(([label, value]) => (
                  <div key={label as string} className="grid gap-2 py-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                    <dt className="text-[0.9rem] font-medium text-navy">{label}</dt>
                    <dd className="text-[1rem] leading-relaxed text-[#3b3d52]">{value ?? tbc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        );
      })}

      <section aria-labelledby="compare-cycles" className="bg-surface-2 py-20 lg:py-28">
        <div className="container-site">
          <h2 id="compare-cycles" className="t-h2 reveal">
            {p.compareTitle}
          </h2>
          <div className="mt-10 overflow-x-auto rounded-[24px] border border-line bg-white">
            <table className="w-full min-w-[760px] text-left text-[0.95rem]">
              <caption className="sr-only">{p.compareTitle}</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="p-5 text-[0.75rem] font-medium uppercase tracking-[0.12em] text-muted">
                    {t.catalogue.criteria}
                  </th>
                  {cycles.map((c) => (
                    <th key={c.id} scope="col" className="p-5 text-[1.05rem] font-semibold text-navy">
                      {c.abbr}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[
                  { label: p.audience, get: (c: (typeof cycles)[number]) => loc(c.audience, lang) },
                  { label: p.duration, get: (c: (typeof cycles)[number]) => (c.duration ? loc(c.duration, lang) : null) },
                  { label: p.qualification, get: (c: (typeof cycles)[number]) => loc(c.qualification, lang) },
                  { label: p.pathways, get: (c: (typeof cycles)[number]) => loc(c.pathways, lang) },
                ].map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="p-5 align-top font-medium text-navy">
                      {row.label}
                    </th>
                    {cycles.map((c) => (
                      <td key={c.id} className="p-5 align-top leading-relaxed text-[#3b3d52]">
                        {row.get(c) ?? tbc}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="p-5 font-medium text-navy">
                    {t.nav.programs}
                  </th>
                  {cycles.map((c) => (
                    <td key={c.id} className="p-5">
                      <Link href={localePath(lang, `/formations?cycle=${c.id}`)} className="font-medium text-navy underline underline-offset-4">
                        {p.seePrograms}
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-sm text-muted">{t.common.pathwaysNote}</p>
        </div>
      </section>

      <AdmissionsCTA lang={lang} surface="pathways" />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.common.home, path: localePath(lang, "/") },
          { name: t.nav.pathways, path: localePath(lang, "/diplomes-parcours") },
        ])}
      />
    </>
  );
}
