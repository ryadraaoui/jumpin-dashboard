import type { JourneyStep } from "@/components/journey/AcademicJourney";
import { loc, type Cycle } from "@/content/types";
import { localePath, type Locale } from "@/i18n/config";

export function toJourneySteps(cycles: Cycle[], lang: Locale): JourneyStep[] {
  return cycles.map((c) => ({
    id: c.id,
    abbr: c.abbr,
    name: loc(c.name, lang),
    short: loc(c.short, lang),
    long: loc(c.long, lang),
    cta: loc(c.ctaLabel, lang),
    href: localePath(lang, `/formations?cycle=${c.id}`),
  }));
}
