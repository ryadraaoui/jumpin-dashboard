import type { Metadata } from "next";
import { ProgramCatalogue } from "@/components/programs/ProgramCatalogue";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { getCycles, getPrograms } from "@/lib/cms";
import { parseFilters } from "@/lib/programs/filter";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { lang } = await params;
  const sp = await searchParams;
  const t = getDictionary(lang);
  const meta = pageMetadata(lang, "/formations", t.catalogue.title.replace(/\.$/, ""), t.catalogue.lead);
  // Filtered views are shareable but not indexable duplicates.
  const filtered = Object.keys(sp).length > 0;
  return { ...meta, robots: filtered ? { index: false, follow: true } : undefined };
}

export default async function CataloguePage({ params, searchParams }: Props) {
  const { lang } = await params;
  const sp = await searchParams;
  const t = getDictionary(lang);
  const [programs, cycles] = await Promise.all([getPrograms(), getCycles()]);
  const initialFilters = parseFilters(sp);
  const compareRaw = typeof sp.compare === "string" ? sp.compare : "";
  const initialCompare = compareRaw.split(",").filter((s) => programs.some((p) => p.slug === s)).slice(0, 3);
  const cycleNames = Object.fromEntries(cycles.map((c) => [c.id, `${c.abbr} — ${loc(c.name, lang)}`]));

  return (
    <>
      <PageHeader
        eyebrow={t.catalogue.eyebrow}
        title={t.catalogue.title}
        lead={t.catalogue.lead}
        crumbs={[{ label: t.common.home, href: localePath(lang, "/") }, { label: t.nav.programs }]}
      />
      <ProgramCatalogue
        lang={lang}
        programs={programs}
        initialFilters={initialFilters}
        initialCompare={initialCompare}
        cycleNames={cycleNames}
      />
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: t.common.home, path: localePath(lang, "/") },
            { name: t.nav.programs, path: localePath(lang, "/formations") },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: programs.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absoluteUrl(localePath(lang, `/formations/${p.slug}`)),
              name: loc(p.title, lang),
            })),
          },
        ]}
      />
    </>
  );
}
