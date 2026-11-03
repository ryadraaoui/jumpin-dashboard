import type { Locale } from "@/i18n/config";

/** A localized string. English falls back to French when missing. */
export type Localized = { fr: string; en?: string };

export function loc(value: Localized | null | undefined, lang: Locale): string {
  if (!value) return "";
  return (lang === "en" ? value.en : value.fr) ?? value.fr;
}

/**
 * Editorial status. "provisional" content is rendered with a visible
 * label and must be validated by the administration before launch.
 */
export type ContentStatus = "verified" | "provisional";

export type CycleId = "daeu" | "aec" | "bachelor" | "master";
export type DomainId = "marketing" | "management" | "digital" | "finance" | "general";
export type FormatId = "on-campus" | "hybrid" | "evening";
export type LanguageId = "fr" | "en";

export type Cycle = {
  id: CycleId;
  order: number;
  abbr: string;
  name: Localized;
  short: Localized;
  long: Localized;
  audience: Localized;
  requirements: Localized[];
  duration: Localized | null;
  qualification: Localized;
  awardingNote: Localized;
  pathways: Localized;
  ctaLabel: Localized;
  status: ContentStatus;
};

export type Program = {
  slug: string;
  status: ContentStatus;
  cycle: CycleId;
  domain: DomainId;
  featured?: boolean;
  title: Localized;
  summary: Localized;
  overview: Localized[];
  skills: Localized[];
  curriculum: { title: Localized; courses: Localized[] }[];
  diploma: Localized;
  awardingInstitution: Localized | null;
  admission: Localized[];
  careers: Localized[];
  faqs: { q: Localized; a: Localized }[];
  facts: {
    durationMonths: number | null;
    durationLabel: Localized | null;
    format: FormatId | null;
    languages: LanguageId[];
    campus: "casablanca";
    nextIntake: Localized | null;
    tuition: Localized | null;
    fees: Localized | null;
  };
};

export type Service = {
  id: string;
  number: string;
  title: Localized;
  summary: Localized;
  details: Localized[];
  howTo: Localized;
  contact?: { label: Localized; href: string } | null;
  hours?: Localized | null;
  status: ContentStatus;
};

export type Faq = { id: string; q: Localized; a: Localized; status: ContentStatus };

export type CampusImage = {
  src: string;
  width: number;
  height: number;
  alt: Localized;
  caption?: Localized;
};

export type Testimonial = {
  id: string;
  name: string;
  program: Localized;
  quote: Localized;
  consentOnFile: boolean;
};

export type SiteSettings = {
  name: string;
  shortName: string;
  tagline: Localized;
  city: string;
  country: string;
  /** null = not yet confirmed; UI shows "à confirmer" rather than inventing. */
  address: Localized | null;
  phone: string | null;
  whatsapp: string | null; // international format, digits only e.g. 2126XXXXXXXX
  email: string | null;
  openingHours: Localized | null;
  social: { label: string; href: string }[];
  intakes: { label: Localized; status: ContentStatus }[];
};
