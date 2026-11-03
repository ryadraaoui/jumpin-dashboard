import type { Metadata } from "next";
import { CampusGallery } from "@/components/campus/CampusGallery";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { getCampusImages, getSettings } from "@/lib/cms";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/campus", t.campus.title.replace(/\.$/, ""), t.campus.lead);
}

export default async function CampusPage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const c = t.campus;
  const [images, settings] = await Promise.all([getCampusImages(), getSettings()]);

  return (
    <>
      <PageHeader
        eyebrow={c.eyebrow}
        title={c.title}
        lead={c.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.campus }]}
      />

      <section aria-labelledby="gallery" className="container-site pb-20">
        <h2 id="gallery" className="sr-only">
          {c.galleryTitle}
        </h2>
        <CampusGallery lang={lang} images={images} />
      </section>

      <section className="border-t border-line py-20 lg:py-28">
        <div className="container-site grid gap-14 md:grid-cols-2 lg:gap-24">
          <div className="reveal">
            <h2 className="t-h2">{c.environmentTitle}</h2>
            <p className="t-lead mt-5">{c.environmentText}</p>
          </div>
          <div className="reveal" style={{ ["--reveal-delay" as string]: "100ms" }}>
            <h2 className="t-h2">{c.communityTitle}</h2>
            <p className="t-lead mt-5">{c.communityText}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="location" className="bg-surface-2 py-20 lg:py-28">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div className="reveal">
            <h2 id="location" className="t-h2">
              {c.locationTitle}
            </h2>
            <p className="mt-6 font-serif text-[clamp(2.6rem,5vw,4.5rem)] leading-none text-navy">
              {settings.city}
              <span className="text-red">.</span>
            </p>
            <p className="mt-5 text-[1.05rem] text-muted">
              {settings.address ? loc(settings.address, lang) : <i>{c.addressPending}</i>}
            </p>
          </div>
          <div className="reveal rounded-[28px] bg-white p-8 sm:p-10">
            <h2 className="t-h3">{c.visitTitle}</h2>
            <p className="mt-3 text-muted">{c.visitText}</p>
            <ButtonLink href={localePath(lang, "/contact#rendez-vous")} className="mt-7" arrow>
              {t.common.bookAppointment}
            </ButtonLink>
          </div>
        </div>
      </section>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.common.home, path: localePath(lang, "/") },
          { name: t.nav.campus, path: localePath(lang, "/campus") },
        ])}
      />
    </>
  );
}
