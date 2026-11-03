import type { SiteSettings } from "./types";

/**
 * Institutional settings. Values left `null` are UNKNOWN and must be
 * supplied by the administration (CMS → "Paramètres du site").
 * The UI never invents a phone number, address or intake date.
 */
export const settings: SiteSettings = {
  name: "Académie de Sherbrooke",
  shortName: "Sherbrooke",
  tagline: { fr: "Business & Digital School", en: "Business & Digital School" },
  city: "Casablanca",
  country: "Maroc",
  address: null,
  phone: null,
  whatsapp: null,
  email: null,
  openingHours: null,
  social: [],
  intakes: [],
};
