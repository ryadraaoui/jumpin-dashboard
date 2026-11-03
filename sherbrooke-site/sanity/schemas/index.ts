/**
 * Sanity Studio schema for the Académie de Sherbrooke website.
 *
 * These are plain schema objects (no `sanity` import) so this repository
 * builds without the Studio installed. To run the Studio:
 *
 *   npm create sanity@latest -- --template clean --project <id> --dataset production
 *   copy this file into the Studio's schemaTypes/, wrap each in defineType()
 *
 * Field names mirror src/content/types.ts, so src/lib/cms/index.ts reads them
 * without mapping. Localized strings are { fr, en } objects.
 *
 * Editorial workflow (draft → review → publish):
 *  - Roles: "Editor" (can create/edit drafts), "Admissions reviewer"
 *    (can publish). Configure in sanity.io/manage → Members → Roles.
 *  - The website reads the `published` perspective only, so drafts are never
 *    public. Sensitive fields (tuition, intake, awarding institution) carry
 *    `status`; only a reviewer should set status = "verified".
 */

const localized = (name: string, title: string, rows = 1) => ({
  name,
  title,
  type: "object",
  fields: [
    { name: "fr", title: "Français", type: rows > 1 ? "text" : "string", rows, validation: (r: any) => r.required() },
    { name: "en", title: "English", type: rows > 1 ? "text" : "string", rows },
  ],
});

const status = {
  name: "status",
  title: "Statut éditorial",
  type: "string",
  initialValue: "provisional",
  options: { list: [{ title: "Provisoire (affiché avec un label)", value: "provisional" }, { title: "Vérifié par l'administration", value: "verified" }], layout: "radio" },
  validation: (r: any) => r.required(),
};

export const program = {
  name: "program",
  title: "Formation",
  type: "document",
  groups: [{ name: "main", title: "Contenu", default: true }, { name: "facts", title: "Faits clés & frais" }],
  fields: [
    status,
    { name: "slug", type: "string", title: "Slug (URL)", description: "ex. bachelor-marketing-digital — ne pas modifier après publication (SEO)", validation: (r: any) => r.required().regex(/^[a-z0-9-]+$/) },
    { name: "cycle", type: "string", options: { list: ["daeu", "aec", "bachelor", "master"] }, validation: (r: any) => r.required() },
    { name: "cycleOrder", type: "number", hidden: true },
    { name: "domain", type: "string", options: { list: ["marketing", "management", "digital", "finance", "general"] } },
    { name: "featured", type: "boolean", title: "Afficher dans « Nos formations phares »" },
    localized("title", "Intitulé"),
    localized("summary", "Résumé (cartes, SEO)", 3),
    { name: "overview", title: "Présentation", type: "array", of: [localized("p", "Paragraphe", 4)] },
    { name: "skills", title: "Compétences", type: "array", of: [localized("s", "Compétence")] },
    {
      name: "curriculum",
      title: "Programme",
      type: "array",
      of: [{ type: "object", fields: [localized("title", "Bloc / année"), { name: "courses", type: "array", of: [localized("c", "Cours")] }] }],
    },
    localized("diploma", "Diplôme obtenu"),
    { ...localized("awardingInstitution", "Établissement délivrant le diplôme"), description: "Laisser vide tant que non confirmé" },
    { name: "admission", title: "Conditions d'admission", type: "array", of: [localized("a", "Condition")] },
    { name: "careers", title: "Débouchés", type: "array", of: [localized("c", "Métier")] },
    { name: "faqs", type: "array", of: [{ type: "object", fields: [localized("q", "Question"), localized("a", "Réponse", 3)] }] },
    {
      name: "facts",
      title: "Faits clés",
      type: "object",
      group: "facts",
      fields: [
        { name: "durationMonths", type: "number" },
        localized("durationLabel", "Durée (libellé)"),
        { name: "format", type: "string", options: { list: ["on-campus", "hybrid", "evening"] } },
        { name: "languages", type: "array", of: [{ type: "string" }], options: { list: ["fr", "en"] } },
        { name: "campus", type: "string", initialValue: "casablanca", readOnly: true },
        localized("nextIntake", "Prochaine rentrée"),
        localized("tuition", "Frais de scolarité"),
        localized("fees", "Frais obligatoires"),
      ],
    },
  ],
};

export const cycle = {
  name: "cycle",
  title: "Cycle",
  type: "document",
  fields: [
    status,
    { name: "id", type: "string", options: { list: ["daeu", "aec", "bachelor", "master"] } },
    { name: "order", type: "number" },
    { name: "abbr", type: "string" },
    localized("name", "Nom"),
    localized("short", "Accroche"),
    localized("long", "Description", 3),
    localized("audience", "Pour qui", 2),
    { name: "requirements", type: "array", of: [localized("r", "Condition")] },
    localized("duration", "Durée"),
    localized("qualification", "Qualification"),
    localized("awardingNote", "Établissement délivrant"),
    localized("pathways", "Passerelles", 2),
    localized("ctaLabel", "Libellé du bouton"),
  ],
};

export const studentService = {
  name: "studentService",
  title: "Service aux étudiants",
  type: "document",
  fields: [
    status,
    { name: "id", type: "string" },
    { name: "number", type: "string" },
    localized("title", "Titre"),
    localized("summary", "Résumé", 2),
    { name: "details", type: "array", of: [localized("d", "Détail")] },
    localized("howTo", "Comment y accéder"),
    { ...localized("hours", "Horaires"), description: "À confirmer avec l'administration avant publication" },
    { name: "contact", type: "object", fields: [localized("label", "Libellé"), { name: "href", type: "string" }] },
  ],
};

export const siteSettings = {
  name: "siteSettings",
  title: "Paramètres du site",
  type: "document",
  fields: [
    { name: "name", type: "string" },
    { name: "shortName", type: "string" },
    localized("tagline", "Signature"),
    { name: "city", type: "string" },
    { name: "country", type: "string" },
    localized("address", "Adresse", 2),
    { name: "phone", type: "string" },
    { name: "whatsapp", type: "string", description: "Format international, chiffres uniquement (ex. 2126XXXXXXXX)" },
    { name: "email", type: "string" },
    localized("openingHours", "Horaires d'ouverture"),
    { name: "social", type: "array", of: [{ type: "object", fields: [{ name: "label", type: "string" }, { name: "href", type: "url" }] }] },
    { name: "intakes", title: "Rentrées", type: "array", of: [{ type: "object", fields: [localized("label", "Rentrée"), status] }] },
  ],
};

export const faq = {
  name: "faq",
  title: "FAQ",
  type: "document",
  fields: [status, { name: "id", type: "string" }, { name: "category", type: "string", options: { list: ["admissions"] } }, { name: "order", type: "number" }, localized("q", "Question"), localized("a", "Réponse", 4)],
};

export const campusImage = {
  name: "campusImage",
  title: "Photo du campus",
  type: "document",
  description: "Photographies authentiques uniquement — pas d'images générées ni de banque d'images présentées comme le campus.",
  fields: [{ name: "image", type: "image", validation: (r: any) => r.required() }, { name: "order", type: "number" }, localized("alt", "Texte alternatif"), localized("caption", "Légende")],
};

export const testimonial = {
  name: "testimonial",
  title: "Témoignage",
  type: "document",
  fields: [
    { name: "name", type: "string" },
    localized("program", "Formation"),
    localized("quote", "Citation", 3),
    { name: "consentOnFile", type: "boolean", title: "Autorisation écrite archivée", description: "Non publié tant que non coché", validation: (r: any) => r.required() },
  ],
};

/** News & events — schema ready; pages to be added once content exists. */
export const news = { name: "news", title: "Actualité", type: "document", fields: [localized("title", "Titre"), { name: "slug", type: "slug" }, { name: "date", type: "date" }, localized("body", "Texte", 10)] };
export const event = { name: "event", title: "Événement", type: "document", fields: [localized("title", "Titre"), { name: "start", type: "datetime" }, localized("place", "Lieu"), localized("body", "Description", 6)] };

export const schemaTypes = [program, cycle, studentService, siteSettings, faq, campusImage, testimonial, news, event];
