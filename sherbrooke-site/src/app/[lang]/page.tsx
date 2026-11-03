import type { Metadata } from "next";
import { Hero } from "@/components/homepage/Hero";
import { ProgramFinder } from "@/components/homepage/ProgramFinder";
import { FeaturedPrograms } from "@/components/homepage/FeaturedPrograms";
import { AcademicJourney } from "@/components/journey/AcademicJourney";
import { WhySherbrooke } from "@/components/homepage/WhySherbrooke";
import { ServicesPreview } from "@/components/homepage/ServicesPreview";
import { StudentStories } from "@/components/homepage/StudentStories";
import { AdmissionsCTA } from "@/components/homepage/AdmissionsCTA";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { getCycles, getFeaturedPrograms, getPrograms, getServices, getTestimonials } from "@/lib/cms";
import { toJourneySteps } from "@/lib/journey";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  const meta = pageMetadata(lang, "/", t.meta.siteTitle, t.meta.siteDescription);
  return { ...meta, title: { absolute: t.meta.siteTitle } };
}

export default async function HomePage({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const t = getDictionary(lang);
  const [cycles, programs, featured, services, testimonials] = await Promise.all([
    getCycles(),
    getPrograms(),
    getFeaturedPrograms(),
    getServices(),
    getTestimonials(),
  ]);

  return (
    <>
      <Hero lang={lang} cycles={cycles} />
      <ProgramFinder lang={lang} programs={programs} cycles={cycles.map((c) => ({ id: c.id, abbr: c.abbr }))} />
      <FeaturedPrograms lang={lang} programs={featured} />
      <div className="border-t border-line bg-white">
        <AcademicJourney
          lang={lang}
          steps={toJourneySteps(cycles, lang)}
          eyebrow={t.home.journeyEyebrow}
          title={t.home.journeyTitle}
          lead={t.home.journeyLead}
          initial={2}
        />
      </div>
      <WhySherbrooke lang={lang} />
      <ServicesPreview lang={lang} services={services} />
      <StudentStories lang={lang} items={testimonials} />
      <AdmissionsCTA lang={lang} />
    </>
  );
}
