import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { AppointmentBooking } from "@/components/admissions/AppointmentBooking";
import { InquiryForm } from "@/components/admissions/InquiryForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { getSettings } from "@/lib/cms";
import { getProgramOptions } from "@/lib/programs/options";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }>; searchParams: Promise<{ programme?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/contact", t.nav.contact, t.contact.lead);
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { lang } = await params;
  const { programme } = await searchParams;
  const t = getDictionary(lang);
  const [settings, options] = await Promise.all([getSettings(), getProgramOptions(lang)]);

  return (
    <>
      <PageHeader
        eyebrow={t.contact.eyebrow}
        title={t.contact.title}
        lead={t.contact.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.contact }]}
      />

      <section id="rendez-vous" aria-labelledby="rdv" className="scroll-mt-28 border-t border-line py-20 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <h2 id="rdv" className="t-h2">
              {t.contact.appointmentTitle}
            </h2>
            <p className="t-body mt-4 max-w-md">{t.contact.appointmentLead}</p>
          </div>
          <div className="rounded-[28px] border border-line p-6 sm:p-10">
            <AppointmentBooking lang={lang} programs={options} defaultProgram={programme} />
          </div>
        </div>
      </section>

      <section id="informations" aria-labelledby="info" className="scroll-mt-28 border-t border-line bg-surface-2 py-20 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <h2 id="info" className="t-h2">
              {t.contact.infoTitle}
            </h2>
            <div className="mt-10">
              <h3 className="text-[0.78rem] font-medium uppercase tracking-[0.14em] text-navy/70">{t.contact.coordinates}</h3>
              <address className="mt-3 space-y-1.5 not-italic text-navy">
                <p>
                  {settings.name} — {settings.city}, {settings.country}
                </p>
                {settings.address && <p>{loc(settings.address, lang)}</p>}
                {settings.phone && (
                  <p>
                    <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="underline underline-offset-4">
                      {settings.phone}
                    </a>
                  </p>
                )}
                {settings.email && (
                  <p>
                    <a href={`mailto:${settings.email}`} className="underline underline-offset-4">
                      {settings.email}
                    </a>
                  </p>
                )}
                {settings.openingHours && <p className="text-muted">{loc(settings.openingHours, lang)}</p>}
                {settings.whatsapp && (
                  <TrackedLink
                    href={`https://wa.me/${settings.whatsapp}`}
                    event="whatsapp_click"
                    props={{ surface: "contact" }}
                    target="_blank"
                    rel="noopener"
                    className="mt-2 inline-flex items-center gap-2 underline underline-offset-4"
                  >
                    <MessageCircle aria-hidden className="size-4" strokeWidth={1.75} />
                    {t.contact.whatsapp}
                  </TrackedLink>
                )}
                {!settings.phone && !settings.email && <p className="max-w-sm text-sm italic text-muted">{t.contact.pending}</p>}
              </address>
            </div>
          </div>
          <div className="rounded-[28px] border border-line bg-white p-6 sm:p-10">
            <InquiryForm lang={lang} programs={options} defaultProgram={programme} surface="contact" />
          </div>
        </div>
      </section>
    </>
  );
}
