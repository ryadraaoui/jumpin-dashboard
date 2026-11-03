import type { Metadata } from "next";
import { ApplicationFlow } from "@/components/admissions/ApplicationFlow";
import { PageHeader } from "@/components/ui/PageHeader";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { buttonClass } from "@/components/ui/Button";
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
  return pageMetadata(lang, "/admissions/candidater", t.apply.title.replace(/\.$/, ""), t.apply.lead);
}

export default async function ApplyPage({ params, searchParams }: Props) {
  const { lang } = await params;
  const { programme } = await searchParams;
  const t = getDictionary(lang);
  const [options, settings] = await Promise.all([getProgramOptions(lang), getSettings()]);
  const external = process.env.NEXT_PUBLIC_APPLICATION_URL;

  return (
    <>
      <PageHeader
        eyebrow={t.apply.eyebrow}
        title={t.apply.title}
        lead={t.apply.lead}
        crumbs={[
          { label: t.common.home, href: localePath(lang, "/") },
          { label: t.nav.admissions, href: localePath(lang, "/admissions") },
          { label: t.common.apply },
        ]}
      />
      <div className="container-site pb-28">
        <div className="mx-auto max-w-3xl rounded-[28px] border border-line p-6 sm:p-10 lg:p-12">
          {external ? (
            <TrackedLink
              href={external}
              event="application_start"
              props={{ program_slug: programme, mode: "external" }}
              className={buttonClass("primary", "lg")}
            >
              {t.apply.external}
            </TrackedLink>
          ) : (
            <ApplicationFlow
              lang={lang}
              programs={options}
              defaultProgram={programme}
              intakes={settings.intakes.map((i) => loc(i.label, lang))}
            />
          )}
        </div>
      </div>
    </>
  );
}
