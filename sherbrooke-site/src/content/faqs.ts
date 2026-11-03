import type { Faq } from "./types";

/** Admissions FAQ. Answers describe the process without inventing figures. */
export const admissionsFaqs: Faq[] = [
  {
    id: "how-to-apply",
    status: "provisional",
    q: { fr: "Comment se déroule une candidature ?", en: "How does the application process work?" },
    a: {
      fr: "Choisissez votre formation, préparez votre dossier, échangez avec un conseiller puis finalisez votre candidature. L'équipe d'admission vous accompagne à chaque étape.",
      en: "Choose your program, prepare your file, speak with an advisor, then finalize your application. The admissions team supports you at every step.",
    },
  },
  {
    id: "documents",
    status: "provisional",
    q: { fr: "Quels documents dois-je fournir ?", en: "Which documents do I need?" },
    a: {
      fr: "En général : pièce d'identité, relevés de notes, diplômes obtenus et photo d'identité. La liste exacte dépend du programme et vous est confirmée par l'équipe d'admission.",
      en: "Typically: ID, transcripts, diplomas obtained and an ID photo. The exact list depends on the program and is confirmed by the admissions team.",
    },
  },
  {
    id: "fees",
    status: "provisional",
    q: { fr: "Quels sont les frais de scolarité ?", en: "What are the tuition fees?" },
    a: {
      fr: "Les frais varient selon le programme. Ils sont indiqués sur chaque fiche dès leur validation, et détaillés lors de votre rendez-vous.",
      en: "Fees vary by program. They are shown on each program page once validated, and detailed during your appointment.",
    },
  },
  {
    id: "pathways",
    status: "provisional",
    q: { fr: "Puis-je poursuivre d'un cycle à l'autre ?", en: "Can I continue from one cycle to the next?" },
    a: {
      fr: "Des passerelles existent, mais elles ne sont pas automatiques : les conditions d'admission varient selon les programmes.",
      en: "Pathways exist but are not automatic: admission requirements vary by program.",
    },
  },
  {
    id: "visit",
    status: "provisional",
    q: { fr: "Puis-je visiter le campus avant de candidater ?", en: "Can I visit the campus before applying?" },
    a: {
      fr: "Oui. Prenez rendez-vous avec notre équipe pour une visite et un entretien d'orientation.",
      en: "Yes. Book an appointment with our team for a visit and a guidance conversation.",
    },
  },
];
