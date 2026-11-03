import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { ApplicationSteps } from "@/components/admissions/ApplicationSteps";
import { InquiryForm } from "@/components/admissions/InquiryForm";
import { Accordion } from "@/components/ui/Accordion";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProvisionalNote } from "@/components/ui/Provisional";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { getAdmissionsFaqs, getCycles, getSettings } from "@/lib/cms";
import { getProgramOptions } from "@/lib/programs/options";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/admissions", t.nav.admissions, t.admissions.lead);
}

export default async function AdmissionsPage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const [faqs, cycles, settings, options] = await Promise.all([getAdmissionsFaqs(), getCycles(), getSettings(), getProgramOptions(lang)]);
  const a = t.admissions;

  return (
    <>
      <PageHeader
        eyebrow={a.eyebrow}
        title={a.title}
        lead={a.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.admissions }]}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={localePath(lang, "/admissions/candidater")} size="lg" arrow>
            {t.common.apply}
          </ButtonLink>
          <ButtonLink href={localePath(lang, "/contact#rendez-vous")} size="lg" variant="secondary">
            {t.common.bookAppointment}
          </ButtonLink>
        </div>
      </PageHeader>

      <section aria-labelledby="steps" className="border-t border-line py-20 lg:py-28">
        <div className="container-site">
          <h2 id="steps" className="t-h2 reveal">
            {a.stepsTitle}
          </h2>
          <div className="mt-14">
            <ApplicationSteps steps={a.steps} />
          </div>
          <p className="mt-10 text-sm text-muted">{a.stepsNote}</p>
        </div>
      </section>

      <section aria-label={a.requirementsTitle} className="bg-surface-2 py-20 lg:py-28">
        <div className="container-site grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div className="reveal">
            <h2 className="t-h2">{a.requirementsTitle}</h2>
            <p className="t-body mt-4 max-w-lg">{a.requirementsText}</p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {cycles.map((c) => (
                <li key={c.id} className="grid gap-2 py-5 sm:grid-cols-[110px_1fr]">
                  <span className="font-semibold text-navy">{c.abbr}</span>
                  <span className="text-[0.97rem] leading-relaxed text-muted">{c.requirements.map((r) => loc(r, lang)).join(" · ")}</span>
                </li>
              ))}
            </ul>
            <Link href={localePath(lang, "/diplomes-parcours")} className="group mt-6 inline-flex items-center gap-2 font-medium text-navy">
              {t.nav.pathways}
              <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
            </Link>
          </div>
          <div className="grid gap-10">
            <div className="reveal">
              <h2 className="t-h3">{a.documentsTitle}</h2>
              <ul className="mt-5 space-y-3">
                {a.documents.map((d) => (
                  <li key={d} className="flex gap-3 text-[1.02rem] text-[#3b3d52]">
                    <span aria-hidden className="mt-[0.75em] h-px w-3 shrink-0 bg-navy/40" />
                    {d}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted">{a.documentsNote}</p>
            </div>
            <div className="reveal">
              <h2 className="t-h3">{a.intakesTitle}</h2>
              {settings.intakes.length ? (
                <ul className="mt-4 space-y-2">
                  {settings.intakes.map((i) => (
                    <li key={i.label.fr} className="text-[1.02rem] text-navy">
                      {loc(i.label, lang)}
                    </li>
                  ))}
                </ul>
              ) : (
                <ProvisionalNote text={a.intakesPending} className="mt-4" />
              )}
            </div>
            <div className="reveal">
              <h2 className="t-h3">{a.tuitionTitle}</h2>
              <p className="t-body mt-3">{a.tuitionText}</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="faq" className="py-20 lg:py-28">
        <div className="container-site grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <h2 id="faq" className="t-h2 reveal">
            {a.faqTitle}
          </h2>
          <Accordion items={faqs.map((f) => ({ id: f.id, title: loc(f.q, lang), content: loc(f.a, lang) }))} />
        </div>
      </section>

      <section id="informations" aria-labelledby="info-form" className="scroll-mt-28 border-t border-line bg-surface-2 py-20 lg:py-28">
        <div className="container-site grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="reveal">
            <h2 id="info-form" className="t-h2">
              {a.formTitle}
            </h2>
            <p className="t-body mt-4 max-w-md">{a.formLead}</p>
            <div className="mt-10">
              <h3 className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-navy/70">{a.contactTitle}</h3>
              <div className="mt-3 space-y-1 text-navy">
                {settings.phone && <p>{settings.phone}</p>}
                {settings.email && <p>{settings.email}</p>}
                {settings.whatsapp && (
                  <TrackedLink
                    href={`https://wa.me/${settings.whatsapp}`}
                    event="whatsapp_click"
                    props={{ surface: "admissions" }}
                    className="inline-flex items-center gap-2 underline underline-offset-4"
                    target="_blank"
                    rel="noopener"
                  >
                    <MessageCircle aria-hidden className="size-4" strokeWidth={1.75} />
                    {t.contact.whatsapp}
                  </TrackedLink>
                )}
                {!settings.phone && !settings.email && <p className="text-sm italic text-muted">{t.contact.pending}</p>}
              </div>
            </div>
          </div>
          <div className="rounded-[28px] border border-line bg-white p-6 sm:p-10">
            <InquiryForm lang={lang} programs={options} surface="admissions" />
          </div>
        </div>
      </section>

      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.common.home, path: localePath(lang, "/") },
            { name: t.nav.admissions, path: localePath(lang, "/admissions") },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: loc(f.q, lang),
              acceptedAnswer: { "@type": "Answer", text: loc(f.a, lang) },
            })),
          },
        ]}
      />
    </>
  );
}
