import type { Program } from "./types";

/**
 * Program catalogue — LOCAL FALLBACK for the CMS.
 *
 * ⚠ STATUS: every entry is "provisional". Titles follow the school's
 * published positioning (Business & Digital School) but the exact list,
 * durations, formats, curricula and awarding bodies have NOT been
 * validated. Tuition, fees and next intake are intentionally null —
 * the UI shows "À confirmer" instead of inventing figures.
 *
 * Once the admissions office validates a program, edit it in the CMS
 * (or here) and set status: "verified".
 */
export const programs: Program[] = [
  {
    slug: "daeu",
    status: "provisional",
    cycle: "daeu",
    domain: "general",
    title: { fr: "DAEU — Accès aux études supérieures", en: "DAEU — Access to Higher Education" },
    summary: {
      fr: "Consolider les fondamentaux et préparer méthodiquement la poursuite d'études supérieures.",
      en: "Strengthen core foundations and prepare methodically for higher education.",
    },
    overview: [
      {
        fr: "Ce parcours s'adresse aux candidats qui souhaitent rejoindre l'enseignement supérieur sans disposer du baccalauréat, ou après une interruption d'études.",
        en: "This pathway is for applicants who want to enter higher education without a baccalaureate, or after a break in their studies.",
      },
      {
        fr: "L'accompagnement met l'accent sur la méthode de travail, l'expression écrite et orale et la construction d'un projet d'orientation réaliste.",
        en: "Support focuses on study methods, written and oral communication, and building a realistic study plan.",
      },
    ],
    skills: [
      { fr: "Méthodologie du travail universitaire", en: "University study methods" },
      { fr: "Expression écrite et argumentation", en: "Written communication and argumentation" },
      { fr: "Raisonnement quantitatif", en: "Quantitative reasoning" },
      { fr: "Construction d'un projet d'études", en: "Building a study plan" },
    ],
    curriculum: [
      {
        title: { fr: "Tronc commun (indicatif)", en: "Core (indicative)" },
        courses: [
          { fr: "Français — expression et analyse", en: "French — expression and analysis" },
          { fr: "Mathématiques appliquées", en: "Applied mathematics" },
          { fr: "Culture générale", en: "General knowledge" },
        ],
      },
      {
        title: { fr: "Accompagnement (indicatif)", en: "Support (indicative)" },
        courses: [
          { fr: "Méthodologie et organisation", en: "Methodology and organization" },
          { fr: "Ateliers d'orientation", en: "Guidance workshops" },
        ],
      },
    ],
    diploma: { fr: "Diplôme d'accès aux études universitaires (DAEU).", en: "University Access Diploma (DAEU)." },
    awardingInstitution: null,
    admission: [
      { fr: "Dossier de candidature", en: "Application file" },
      { fr: "Entretien d'orientation", en: "Guidance interview" },
      { fr: "Conditions précises à confirmer par l'administration", en: "Exact requirements to be confirmed by the administration" },
    ],
    careers: [
      { fr: "Poursuite d'études en AEC ou en Bachelor, sous réserve d'admission", en: "Further study in an AEC or Bachelor, subject to admission" },
    ],
    faqs: [
      {
        q: { fr: "Le DAEU donne-t-il automatiquement accès à un Bachelor ?", en: "Does the DAEU automatically give access to a Bachelor?" },
        a: {
          fr: "Non. Il peut permettre de candidater, mais chaque programme applique ses propres conditions d'admission.",
          en: "No. It may allow you to apply, but each program applies its own admission requirements.",
        },
      },
    ],
    facts: {
      durationMonths: 12,
      durationLabel: { fr: "1 année académique (à confirmer)", en: "1 academic year (to be confirmed)" },
      format: "on-campus",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "aec-marketing-numerique",
    status: "provisional",
    cycle: "aec",
    domain: "marketing",
    featured: true,
    title: { fr: "AEC Marketing numérique", en: "AEC Digital Marketing" },
    summary: {
      fr: "Maîtriser les leviers du marketing en ligne : contenus, réseaux sociaux, publicité et mesure de la performance.",
      en: "Master online marketing levers: content, social media, advertising and performance measurement.",
    },
    overview: [
      {
        fr: "Une formation courte et pratique pour concevoir, piloter et mesurer des actions de marketing numérique.",
        en: "A short, practical program to design, run and measure digital marketing actions.",
      },
      {
        fr: "Les apprentissages s'appuient sur des cas réels et des projets menés pour des organisations.",
        en: "Learning is grounded in real cases and projects carried out for organizations.",
      },
    ],
    skills: [
      { fr: "Stratégie de contenu et ligne éditoriale", en: "Content strategy and editorial line" },
      { fr: "Gestion des réseaux sociaux", en: "Social media management" },
      { fr: "Publicité en ligne", en: "Online advertising" },
      { fr: "Analyse de données marketing", en: "Marketing analytics" },
    ],
    curriculum: [
      {
        title: { fr: "Fondamentaux (indicatif)", en: "Foundations (indicative)" },
        courses: [
          { fr: "Principes du marketing", en: "Marketing principles" },
          { fr: "Comportement du consommateur en ligne", en: "Online consumer behaviour" },
        ],
      },
      {
        title: { fr: "Pratique numérique (indicatif)", en: "Digital practice (indicative)" },
        courses: [
          { fr: "Création de contenus", en: "Content creation" },
          { fr: "Réseaux sociaux et communautés", en: "Social media and communities" },
          { fr: "Référencement et publicité", en: "Search and advertising" },
          { fr: "Mesure et tableaux de bord", en: "Measurement and dashboards" },
        ],
      },
    ],
    diploma: { fr: "Attestation d'études collégiales (AEC).", en: "Attestation of College Studies (AEC)." },
    awardingInstitution: null,
    admission: [
      { fr: "Baccalauréat ou équivalent (à confirmer)", en: "Baccalaureate or equivalent (to be confirmed)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    careers: [
      { fr: "Assistant·e marketing digital", en: "Digital marketing assistant" },
      { fr: "Community manager", en: "Community manager" },
      { fr: "Chargé·e de contenus", en: "Content officer" },
    ],
    faqs: [],
    facts: {
      durationMonths: 12,
      durationLabel: { fr: "Durée à confirmer", en: "Duration to be confirmed" },
      format: "on-campus",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "aec-gestion-des-affaires",
    status: "provisional",
    cycle: "aec",
    domain: "management",
    title: { fr: "AEC Gestion des affaires", en: "AEC Business Management" },
    summary: {
      fr: "Acquérir les bases opérationnelles de la gestion : organisation, vente, comptabilité et relation client.",
      en: "Acquire the operational foundations of management: organization, sales, accounting and customer relations.",
    },
    overview: [
      {
        fr: "Un parcours pour comprendre le fonctionnement d'une entreprise et contribuer rapidement à sa gestion quotidienne.",
        en: "A pathway to understand how a business works and contribute quickly to its day-to-day management.",
      },
    ],
    skills: [
      { fr: "Organisation et gestion de projet", en: "Organization and project management" },
      { fr: "Techniques de vente", en: "Sales techniques" },
      { fr: "Bases de la comptabilité", en: "Accounting basics" },
      { fr: "Outils bureautiques avancés", en: "Advanced office tools" },
    ],
    curriculum: [
      {
        title: { fr: "Modules (indicatif)", en: "Modules (indicative)" },
        courses: [
          { fr: "Introduction à la gestion", en: "Introduction to management" },
          { fr: "Comptabilité générale", en: "Financial accounting" },
          { fr: "Vente et relation client", en: "Sales and customer relations" },
          { fr: "Communication professionnelle", en: "Professional communication" },
        ],
      },
    ],
    diploma: { fr: "Attestation d'études collégiales (AEC).", en: "Attestation of College Studies (AEC)." },
    awardingInstitution: null,
    admission: [
      { fr: "Baccalauréat ou équivalent (à confirmer)", en: "Baccalaureate or equivalent (to be confirmed)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    careers: [
      { fr: "Assistant·e de gestion", en: "Management assistant" },
      { fr: "Conseiller·ère commercial·e", en: "Sales advisor" },
    ],
    faqs: [],
    facts: {
      durationMonths: 12,
      durationLabel: { fr: "Durée à confirmer", en: "Duration to be confirmed" },
      format: "evening",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "bachelor-marketing-digital",
    status: "provisional",
    cycle: "bachelor",
    domain: "marketing",
    featured: true,
    title: { fr: "Bachelor Marketing Digital", en: "Bachelor in Digital Marketing" },
    summary: {
      fr: "Concevoir et piloter des stratégies de marque et d'acquisition dans un environnement numérique.",
      en: "Design and lead brand and acquisition strategies in a digital environment.",
    },
    overview: [
      {
        fr: "Le Bachelor Marketing Digital forme des profils capables de relier stratégie de marque, expérience client et performance mesurable.",
        en: "The Bachelor in Digital Marketing trains profiles who connect brand strategy, customer experience and measurable performance.",
      },
      {
        fr: "La pédagogie par compétences alterne apports théoriques, études de cas et projets concrets menés en équipe.",
        en: "Competency-based teaching alternates theory, case studies and real team projects.",
      },
    ],
    skills: [
      { fr: "Stratégie marketing et de marque", en: "Marketing and brand strategy" },
      { fr: "Acquisition et fidélisation", en: "Acquisition and retention" },
      { fr: "Expérience client", en: "Customer experience" },
      { fr: "Analyse de données et pilotage", en: "Data analysis and performance management" },
      { fr: "Gestion de projet", en: "Project management" },
    ],
    curriculum: [
      {
        title: { fr: "Année 1 (indicatif)", en: "Year 1 (indicative)" },
        courses: [
          { fr: "Fondamentaux du marketing", en: "Marketing fundamentals" },
          { fr: "Économie et environnement de l'entreprise", en: "Economics and business environment" },
          { fr: "Outils numériques", en: "Digital tools" },
        ],
      },
      {
        title: { fr: "Année 2 (indicatif)", en: "Year 2 (indicative)" },
        courses: [
          { fr: "Marketing des réseaux sociaux", en: "Social media marketing" },
          { fr: "Référencement et publicité en ligne", en: "Search and online advertising" },
          { fr: "Études de marché", en: "Market research" },
        ],
      },
      {
        title: { fr: "Année 3 (indicatif)", en: "Year 3 (indicative)" },
        courses: [
          { fr: "Stratégie de marque", en: "Brand strategy" },
          { fr: "Analyse de la performance", en: "Performance analytics" },
          { fr: "Projet professionnel", en: "Professional project" },
        ],
      },
    ],
    diploma: { fr: "Bachelor (premier cycle).", en: "Bachelor (undergraduate)." },
    awardingInstitution: null,
    admission: [
      { fr: "Baccalauréat ou équivalent", en: "Baccalaureate or equivalent" },
      { fr: "Étude du dossier académique", en: "Academic record review" },
      { fr: "Entretien de motivation", en: "Motivation interview" },
    ],
    careers: [
      { fr: "Chargé·e de marketing digital", en: "Digital marketing officer" },
      { fr: "Responsable acquisition", en: "Acquisition lead" },
      { fr: "Chef·fe de projet web", en: "Web project manager" },
    ],
    faqs: [
      {
        q: { fr: "Faut-il des connaissances techniques pour candidater ?", en: "Do I need technical knowledge to apply?" },
        a: {
          fr: "Les prérequis exacts sont précisés par l'équipe d'admission lors de l'entretien.",
          en: "Exact prerequisites are explained by the admissions team during the interview.",
        },
      },
    ],
    facts: {
      durationMonths: 36,
      durationLabel: { fr: "3 ans (à confirmer)", en: "3 years (to be confirmed)" },
      format: "on-campus",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "bachelor-management-international",
    status: "provisional",
    cycle: "bachelor",
    domain: "management",
    featured: true,
    title: { fr: "Bachelor Management & Business International", en: "Bachelor in Management & International Business" },
    summary: {
      fr: "Comprendre les organisations, décider et agir dans un contexte international.",
      en: "Understand organizations, make decisions and act in an international context.",
    },
    overview: [
      {
        fr: "Ce Bachelor développe une vision globale de l'entreprise — stratégie, finance, ressources humaines, commerce — avec une ouverture internationale.",
        en: "This Bachelor builds a global view of business — strategy, finance, HR, trade — with an international outlook.",
      },
    ],
    skills: [
      { fr: "Analyse stratégique", en: "Strategic analysis" },
      { fr: "Gestion financière", en: "Financial management" },
      { fr: "Management d'équipe", en: "Team management" },
      { fr: "Commerce international", en: "International trade" },
    ],
    curriculum: [
      {
        title: { fr: "Fondamentaux (indicatif)", en: "Foundations (indicative)" },
        courses: [
          { fr: "Management des organisations", en: "Organizational management" },
          { fr: "Comptabilité et finance", en: "Accounting and finance" },
          { fr: "Droit des affaires", en: "Business law" },
        ],
      },
      {
        title: { fr: "Approfondissement (indicatif)", en: "Advanced (indicative)" },
        courses: [
          { fr: "Stratégie d'entreprise", en: "Corporate strategy" },
          { fr: "Commerce international", en: "International trade" },
          { fr: "Management interculturel", en: "Cross-cultural management" },
        ],
      },
    ],
    diploma: { fr: "Bachelor (premier cycle).", en: "Bachelor (undergraduate)." },
    awardingInstitution: null,
    admission: [
      { fr: "Baccalauréat ou équivalent", en: "Baccalaureate or equivalent" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    careers: [
      { fr: "Assistant·e chef de produit", en: "Assistant product manager" },
      { fr: "Chargé·e de développement commercial", en: "Business development officer" },
      { fr: "Gestionnaire import-export", en: "Import-export coordinator" },
    ],
    faqs: [],
    facts: {
      durationMonths: 36,
      durationLabel: { fr: "3 ans (à confirmer)", en: "3 years (to be confirmed)" },
      format: "on-campus",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "master-strategie-digitale",
    status: "provisional",
    cycle: "master",
    domain: "digital",
    featured: true,
    title: { fr: "Master Stratégie & Transformation Digitale", en: "Master in Digital Strategy & Transformation" },
    summary: {
      fr: "Piloter la transformation numérique des organisations et conduire le changement.",
      en: "Lead the digital transformation of organizations and drive change.",
    },
    overview: [
      {
        fr: "Ce Master prépare à concevoir une stratégie numérique, à piloter des projets de transformation et à accompagner les équipes.",
        en: "This Master prepares you to design a digital strategy, lead transformation projects and support teams through change.",
      },
    ],
    skills: [
      { fr: "Stratégie numérique", en: "Digital strategy" },
      { fr: "Conduite du changement", en: "Change management" },
      { fr: "Pilotage par la donnée", en: "Data-driven management" },
      { fr: "Innovation et nouveaux modèles d'affaires", en: "Innovation and new business models" },
    ],
    curriculum: [
      {
        title: { fr: "Modules (indicatif)", en: "Modules (indicative)" },
        courses: [
          { fr: "Stratégie et transformation", en: "Strategy and transformation" },
          { fr: "Gouvernance des données", en: "Data governance" },
          { fr: "Management de l'innovation", en: "Innovation management" },
          { fr: "Mémoire professionnel", en: "Professional thesis" },
        ],
      },
    ],
    diploma: { fr: "Master (deuxième cycle).", en: "Master (graduate)." },
    awardingInstitution: null,
    admission: [
      { fr: "Bachelor ou équivalent (Bac+3)", en: "Bachelor or equivalent (3-year degree)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    careers: [
      { fr: "Chef·fe de projet transformation", en: "Transformation project manager" },
      { fr: "Consultant·e en stratégie numérique", en: "Digital strategy consultant" },
    ],
    faqs: [],
    facts: {
      durationMonths: 24,
      durationLabel: { fr: "2 ans (à confirmer)", en: "2 years (to be confirmed)" },
      format: "hybrid",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
  {
    slug: "master-finance-controle",
    status: "provisional",
    cycle: "master",
    domain: "finance",
    title: { fr: "Master Finance & Contrôle de gestion", en: "Master in Finance & Management Control" },
    summary: {
      fr: "Analyser, piloter et sécuriser la performance financière des organisations.",
      en: "Analyse, steer and secure the financial performance of organizations.",
    },
    overview: [
      {
        fr: "Un parcours exigeant pour maîtriser l'analyse financière, le contrôle de gestion et l'aide à la décision.",
        en: "A demanding program to master financial analysis, management control and decision support.",
      },
    ],
    skills: [
      { fr: "Analyse financière", en: "Financial analysis" },
      { fr: "Contrôle de gestion", en: "Management control" },
      { fr: "Budget et prévision", en: "Budgeting and forecasting" },
      { fr: "Aide à la décision", en: "Decision support" },
    ],
    curriculum: [
      {
        title: { fr: "Modules (indicatif)", en: "Modules (indicative)" },
        courses: [
          { fr: "Finance d'entreprise", en: "Corporate finance" },
          { fr: "Contrôle de gestion", en: "Management control" },
          { fr: "Audit et gestion des risques", en: "Audit and risk management" },
        ],
      },
    ],
    diploma: { fr: "Master (deuxième cycle).", en: "Master (graduate)." },
    awardingInstitution: null,
    admission: [
      { fr: "Bachelor ou équivalent (Bac+3)", en: "Bachelor or equivalent (3-year degree)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    careers: [
      { fr: "Contrôleur·se de gestion", en: "Management controller" },
      { fr: "Analyste financier·ère", en: "Financial analyst" },
    ],
    faqs: [],
    facts: {
      durationMonths: 24,
      durationLabel: { fr: "2 ans (à confirmer)", en: "2 years (to be confirmed)" },
      format: "evening",
      languages: ["fr"],
      campus: "casablanca",
      nextIntake: null,
      tuition: null,
      fees: null,
    },
  },
];
