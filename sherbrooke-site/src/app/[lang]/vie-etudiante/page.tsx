import type { Metadata } from "next";
import { ServiceGrid } from "@/components/services/ServiceGrid";
import { AdmissionsCTA } from "@/components/homepage/AdmissionsCTA";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProvisionalNote } from "@/components/ui/Provisional";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { getServices } from "@/lib/cms";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMetadata(lang, "/vie-etudiante", t.life.title, t.life.lead);
}

export default async function StudentLifePage({ params }: Props) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const services = await getServices();
  return (
    <>
      <PageHeader
        eyebrow={t.life.eyebrow}
        title={t.life.title}
        lead={t.life.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.studentLife }]}
      />
      <section className="container-site pb-20">
        <ServiceGrid lang={lang} services={services} />
        {services.some((s) => s.status === "provisional") && <ProvisionalNote text={t.common.provisionalLong} className="mt-8" />}
      </section>
      <AdmissionsCTA lang={lang} surface="student_life" />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.common.home, path: localePath(lang, "/") },
          { name: t.nav.studentLife, path: localePath(lang, "/vie-etudiante") },
        ])}
      />
    </>
  );
}
