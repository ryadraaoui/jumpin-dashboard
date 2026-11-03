import type { Metadata } from "next";
import { WhySherbrooke } from "@/components/homepage/WhySherbrooke";
import { AdmissionsCTA } from "@/components/homepage/AdmissionsCTA";
import { PageHeader } from "@/components/ui/PageHeader";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/pourquoi-sherbrooke", t.nav.why, t.school.lead);
}

export default async function WhyPage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const s = t.school;
  return (
    <>
      <PageHeader
        eyebrow={s.eyebrow}
        title={s.title}
        lead={s.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.why }]}
      />
      <section className="border-t border-line py-20 lg:py-28">
        <div className="container-site grid gap-14 md:grid-cols-2 lg:gap-24">
          <div className="reveal">
            <h2 className="t-h2">{s.approachTitle}</h2>
            <p className="t-lead mt-5">{s.approachText}</p>
          </div>
          <div className="reveal" style={{ ["--reveal-delay" as string]: "100ms" }}>
            <h2 className="t-h2">{s.identityTitle}</h2>
            <p className="t-lead mt-5">{s.identityText}</p>
          </div>
        </div>
      </section>
      <WhySherbrooke lang={lang} />
      <AdmissionsCTA lang={lang} surface="why" />
    </>
  );
}
