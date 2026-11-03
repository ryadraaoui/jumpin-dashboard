import type { DomainId, FormatId, LanguageId, Localized } from "./types";

export const domains: Record<DomainId, Localized> = {
  marketing: { fr: "Marketing & Communication", en: "Marketing & Communication" },
  management: { fr: "Management & Business", en: "Management & Business" },
  digital: { fr: "Digital & Transformation", en: "Digital & Transformation" },
  finance: { fr: "Finance & Gestion", en: "Finance & Accounting" },
  general: { fr: "Accès aux études", en: "Access to higher education" },
};

export const formats: Record<FormatId, Localized> = {
  "on-campus": { fr: "Présentiel", en: "On campus" },
  hybrid: { fr: "Hybride", en: "Hybrid" },
  evening: { fr: "Cours du soir", en: "Evening classes" },
};

export const languagesLabel: Record<LanguageId, Localized> = {
  fr: { fr: "Français", en: "French" },
  en: { fr: "Anglais", en: "English" },
};

export const durationBuckets = [
  { id: "short", label: { fr: "12 mois ou moins", en: "12 months or less" }, test: (m: number) => m <= 12 },
  { id: "mid", label: { fr: "13 à 24 mois", en: "13 to 24 months" }, test: (m: number) => m > 12 && m <= 24 },
  { id: "long", label: { fr: "Plus de 24 mois", en: "More than 24 months" }, test: (m: number) => m > 24 },
] as const;
