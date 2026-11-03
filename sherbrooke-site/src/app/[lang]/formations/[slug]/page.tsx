import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { ProgramCard, cycleAbbr } from "@/components/programs/ProgramCard";
import { SectionNav } from "@/components/programs/SectionNav";
import { ProgramViewTracker } from "@/components/programs/ProgramViewTracker";
import { MobileStickyCTA } from "@/components/programs/MobileStickyCTA";
import { Accordion } from "@/components/ui/Accordion";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProvisionalBadge, ProvisionalNote } from "@/components/ui/Provisional";
import { getDictionary } from "@/i18n";
import { localePath, locales, type Locale } from "@/i18n/config";
import { formats, languagesLabel } from "@/content/taxonomy";
import { loc } from "@/content/types";
import { getCycles, getProgram, getPrograms, getSettings } from "@/lib/cms";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale; slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const programs = await getPrograms();
  return locales.flatMap((lang) => programs.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await getProgram(slug);
  if (!p) return {};
  return pageMetadata(lang, `/formations/${slug}`, loc(p.title, lang), loc(p.summary, lang));
}

export default async function ProgramPage({ params }: Props) {
  const { lang, slug } = await params;
  const [program, cycles, all, settings] = await Promise.all([getProgram(slug), getCycles(), getPrograms(), getSettings()]);
  if (!program) notFound();
  const t = getDictionary(lang);
  const cycle = cycles.find((c) => c.id === program.cycle)!;
  const tbc = t.common.toConfirm;
  const v = (x: { fr: string; en?: string } | null) => (x ? loc(x, lang) : null);
  const related = all.filter((p) => p.cycle === program.cycle && p.slug !== program.slug).slice(0, 3);
  const applyHref = localePath(lang, `/admissions/candidater?programme=${program.slug}`);
  const advisorHref = localePath(lang, `/contact?programme=${program.slug}#rendez-vous`);

  const facts: { label: string; value: string | null }[] = [
    { label: t.program.facts.level, value: `${cycle.abbr} — ${loc(cycle.name, lang)}` },
    { label: t.program.facts.duration, value: v(program.facts.durationLabel) },
    { label: t.program.facts.campus, value: settings.city },
    { label: t.program.facts.language, value: program.facts.languages.map((l) => loc(languagesLabel[l], lang)).join(", ") },
    { label: t.program.facts.format, value: program.facts.format ? loc(formats[program.facts.format], lang) : null },
    { label: t.program.facts.awarding, value: v(program.awardingInstitution) },
    { label: t.program.facts.intake, value: v(program.facts.nextIntake) },
    { label: t.program.facts.tuition, value: v(program.facts.tuition) },
    { label: t.program.facts.fees, value: v(program.facts.fees) },
  ];

  const s = t.program.sections;
  const sections = [
    { id: "presentation", label: s.overview },
    { id: "competences", label: s.skills },
    { id: "programme", label: s.curriculum },
    { id: "diplome", label: s.diploma },
    { id: "admission", label: s.admission },
    { id: "frais", label: s.fees },
    { id: "debouches", label: s.careers },
    { id: "faq", label: s.faq },
  ];

  const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-44 border-t border-line py-14 first:border-t-0 first:pt-4 lg:py-16">
      <h2 id={`${id}-h`} className="t-h2 text-[clamp(1.6rem,2.6vw,2.25rem)]">
        {title}
      </h2>
      <div className="mt-7">{children}</div>
    </section>
  );

  const bullet = (items: { fr: string; en?: string }[]) => (
    <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {items.map((i) => (
        <li key={i.fr} className="flex gap-3 text-[1.02rem] leading-relaxed text-[#3b3d52]">
          <Check aria-hidden strokeWidth={1.75} className="mt-1 size-4 shrink-0 text-navy" />
          {loc(i, lang)}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <ProgramViewTracker slug={program.slug} cycle={program.cycle} />
      <PageHeader
        eyebrow={`${cycle.abbr} · ${loc(cycle.name, lang)}`}
        title={loc(program.title, lang)}
        lead={loc(program.summary, lang)}
        crumbs={[
          { label: t.common.home, href: localePath(lang, "/") },
          { label: t.nav.programs, href: localePath(lang, "/formations") },
          { label: cycle.abbr, href: localePath(lang, `/formations?cycle=${cycle.id}`) },
          { label: loc(program.title, lang) },
        ]}
        className="lg:pb-12"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <ButtonLink href={applyHref} size="lg" arrow>
            {t.common.apply}
          </ButtonLink>
          <ButtonLink href={advisorHref} size="lg" variant="secondary">
            {t.common.talkToAdvisor}
          </ButtonLink>
          {program.status === "provisional" && <ProvisionalBadge label={t.common.provisional} className="sm:ml-3" />}
        </div>
      </PageHeader>

      {/* Key facts */}
      <div className="container-site pb-12">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[24px] border border-line bg-line md:grid-cols-3 xl:grid-cols-5">
          {facts.slice(0, 5).map((f) => (
            <div key={f.label} className="bg-white p-5 sm:p-6">
              <dt className="text-[0.75rem] font-medium uppercase tracking-[0.12em] text-muted">{f.label}</dt>
              <dd className="mt-2 text-[1.02rem] font-medium leading-snug text-navy">
                {f.value ?? <span className="font-normal italic text-muted">{tbc}</span>}
              </dd>
            </div>
          ))}
        </dl>
        {program.status === "provisional" && <ProvisionalNote text={t.program.provisionalBanner} className="mt-4" />}
      </div>

      <SectionNav sections={sections} label={t.program.onThisPage} />

      <div className="container-site grid gap-12 pb-24 pt-10 lg:grid-cols-[1fr_340px] lg:gap-20">
        <div className="min-w-0">
          <Section id="presentation" title={s.overview}>
            <div className="max-w-3xl space-y-5 text-[1.1rem] leading-[1.7] text-[#3b3d52]">
              {program.overview.map((p) => (
                <p key={p.fr}>{loc(p, lang)}</p>
              ))}
            </div>
          </Section>

          <Section id="competences" title={t.program.skillsTitle}>
            {bullet(program.skills)}
          </Section>

          <Section id="programme" title={t.program.curriculumTitle}>
            <Accordion
              defaultOpen={[program.curriculum[0]?.title.fr ?? ""]}
              items={program.curriculum.map((block) => ({
                id: block.title.fr,
                title: loc(block.title, lang),
                meta: `${block.courses.length} ${lang === "fr" ? "cours" : "courses"}`,
                content: (
                  <ul className="space-y-2">
                    {block.courses.map((c) => (
                      <li key={c.fr} className="flex gap-3">
                        <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-navy/40" />
                        {loc(c, lang)}
                      </li>
                    ))}
                  </ul>
                ),
              }))}
            />
            <p className="mt-5 text-sm text-muted">{t.program.curriculumNote}</p>
          </Section>

          <Section id="diplome" title={t.program.diplomaTitle}>
            <dl className="grid gap-6 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">{t.program.diplomaTitle}</dt>
                <dd className="mt-1 text-[1.1rem] font-medium text-navy">{loc(program.diploma, lang)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">{t.program.facts.awarding}</dt>
                <dd className="mt-1 text-[1.1rem] font-medium text-navy">
                  {v(program.awardingInstitution) ?? <span className="font-normal italic text-muted">{tbc}</span>}
                </dd>
              </div>
            </dl>
          </Section>

          <Section id="admission" title={t.program.admissionTitle}>
            {bullet(program.admission)}
            <p className="mt-6 text-sm text-muted">{t.common.pathwaysNote}</p>
          </Section>

          <Section id="frais" title={t.program.feesTitle}>
            <dl className="grid gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-2">
              {facts.slice(7).map((f) => (
                <div key={f.label} className="bg-white p-6">
                  <dt className="text-sm text-muted">{f.label}</dt>
                  <dd className="mt-1 text-[1.15rem] font-medium text-navy">
                    {f.value ?? <span className="font-normal italic text-muted">{tbc}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted">{t.program.feesNote}</p>
          </Section>

          <Section id="debouches" title={t.program.careersTitle}>
            {bullet(program.careers)}
          </Section>

          <Section id="faq" title={t.program.faqTitle}>
            {program.faqs.length ? (
              <Accordion items={program.faqs.map((f) => ({ id: f.q.fr, title: loc(f.q, lang), content: loc(f.a, lang) }))} />
            ) : (
              <p className="text-[1.02rem] text-muted">{t.program.noFaq}</p>
            )}
          </Section>
        </div>

        {/* Desktop admissions summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-44 rounded-[24px] border border-line bg-surface-2 p-7">
            <p className="text-[0.75rem] font-medium uppercase tracking-[0.14em] text-red">{cycleAbbr[program.cycle]}</p>
            <p className="mt-2 text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-navy">{t.program.summaryTitle}</p>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{t.program.summaryText}</p>
            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[0.92rem]">
              {[facts[1], facts[6], facts[7]].map((f) => (
                <div key={f.label} className="flex justify-between gap-4">
                  <dt className="text-muted">{f.label}</dt>
                  <dd className="text-right font-medium text-navy">{f.value ?? <span className="font-normal italic text-muted">{tbc}</span>}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex flex-col gap-2.5">
              <ButtonLink href={applyHref} arrow>
                {t.common.apply}
              </ButtonLink>
              <ButtonLink href={advisorHref} variant="secondary">
                {t.common.talkToAdvisor}
              </ButtonLink>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="border-t border-line bg-surface-2 py-20">
          <div className="container-site">
            <h2 id="related" className="t-h2 text-[clamp(1.6rem,2.6vw,2.25rem)]">
              {t.program.related}
            </h2>
            <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug}>
                  <ProgramCard program={p} lang={lang} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <MobileStickyCTA
        applyHref={applyHref}
        applyLabel={t.common.apply}
        advisorHref={advisorHref}
        advisorLabel={t.common.talkToAdvisor}
        slug={program.slug}
      />

      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.common.home, path: localePath(lang, "/") },
            { name: t.nav.programs, path: localePath(lang, "/formations") },
            { name: loc(program.title, lang), path: localePath(lang, `/formations/${program.slug}`) },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: loc(program.title, lang),
            description: loc(program.summary, lang),
            url: absoluteUrl(localePath(lang, `/formations/${program.slug}`)),
            inLanguage: program.facts.languages,
            educationalCredentialAwarded: loc(program.diploma, lang),
            provider: { "@type": "EducationalOrganization", name: settings.name, sameAs: absoluteUrl("/") },
            hasCourseInstance: {
              "@type": "CourseInstance",
              courseMode: program.facts.format === "hybrid" ? "Blended" : "Onsite",
              location: { "@type": "Place", name: `${settings.name} — ${settings.city}`, address: { "@type": "PostalAddress", addressLocality: settings.city, addressCountry: "MA" } },
            },
          },
        ]}
      />
    </>
  );
}
