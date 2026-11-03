import type { Cycle } from "./types";

/**
 * Academic cycles offered at the Casablanca campus.
 *
 * ⚠ STATUS: provisional. The cycle definitions below use the generally
 * accepted meaning of each credential. Durations, admission requirements
 * and awarding bodies MUST be confirmed by the academic administration
 * for each actual program before publication.
 */
export const cycles: Cycle[] = [
  {
    id: "daeu",
    order: 1,
    abbr: "DAEU",
    status: "provisional",
    name: {
      fr: "Diplôme d'accès aux études universitaires",
      en: "University Access Diploma",
    },
    short: {
      fr: "Reprendre ou ouvrir l'accès aux études supérieures.",
      en: "Open or reopen the door to higher education.",
    },
    long: {
      fr: "Le DAEU s'adresse aux candidats qui souhaitent accéder aux études supérieures sans disposer du baccalauréat. Il consolide les fondamentaux et prépare méthodiquement à la poursuite d'études.",
      en: "The DAEU is designed for applicants who wish to access higher education without holding a baccalaureate. It strengthens core foundations and prepares students methodically for further study.",
    },
    audience: {
      fr: "Candidats non titulaires du baccalauréat, en reprise d'études ou en réorientation.",
      en: "Applicants without a baccalaureate, returning to study or changing direction.",
    },
    requirements: [
      { fr: "Conditions d'âge et de parcours à confirmer par l'administration", en: "Age and background requirements to be confirmed by the administration" },
      { fr: "Entretien d'orientation", en: "Guidance interview" },
    ],
    duration: null,
    qualification: {
      fr: "Diplôme d'accès aux études universitaires.",
      en: "University access diploma.",
    },
    awardingNote: {
      fr: "Organisme de délivrance à confirmer.",
      en: "Awarding body to be confirmed.",
    },
    pathways: {
      fr: "Peut permettre de candidater à une AEC ou à un Bachelor, sous réserve des conditions d'admission de chaque programme.",
      en: "May allow you to apply to an AEC or a Bachelor, subject to each program's admission requirements.",
    },
    ctaLabel: { fr: "Explorer le DAEU", en: "Explore the DAEU" },
  },
  {
    id: "aec",
    order: 2,
    abbr: "AEC",
    status: "provisional",
    name: {
      fr: "Attestation d'études collégiales",
      en: "Attestation of College Studies",
    },
    short: {
      fr: "Une formation courte, concrète et orientée métier.",
      en: "A short, practical, career-focused program.",
    },
    long: {
      fr: "L'AEC est une formation collégiale ciblée, conçue pour développer rapidement des compétences professionnelles directement applicables en entreprise.",
      en: "The AEC is a focused college-level program designed to quickly build professional skills that apply directly in the workplace.",
    },
    audience: {
      fr: "Bacheliers, professionnels en reconversion et candidats visant une insertion rapide.",
      en: "Baccalaureate holders, career changers and applicants seeking fast entry into work.",
    },
    requirements: [
      { fr: "Baccalauréat ou équivalent (à confirmer selon le programme)", en: "Baccalaureate or equivalent (to be confirmed per program)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    duration: null,
    qualification: {
      fr: "Attestation d'études collégiales.",
      en: "Attestation of College Studies.",
    },
    awardingNote: {
      fr: "Organisme de délivrance précisé sur chaque fiche programme.",
      en: "Awarding body specified on each program page.",
    },
    pathways: {
      fr: "Peut constituer une passerelle vers un Bachelor dans le même domaine, selon les conditions d'admission.",
      en: "May serve as a pathway to a Bachelor in the same field, depending on admission requirements.",
    },
    ctaLabel: { fr: "Explorer les AEC", en: "Explore AEC programs" },
  },
  {
    id: "bachelor",
    order: 3,
    abbr: "Bachelor",
    status: "provisional",
    name: { fr: "Bachelor", en: "Bachelor" },
    short: {
      fr: "Approfondir ses compétences et construire un projet professionnel.",
      en: "Deepen your skills and build a professional project.",
    },
    long: {
      fr: "Approfondissez vos compétences et construisez un projet professionnel dans votre domaine de spécialisation.",
      en: "Deepen your skills and build a professional project in your chosen specialization.",
    },
    audience: {
      fr: "Bacheliers et titulaires d'une AEC souhaitant un premier cycle complet.",
      en: "Baccalaureate and AEC holders seeking a full undergraduate cycle.",
    },
    requirements: [
      { fr: "Baccalauréat ou équivalent", en: "Baccalaureate or equivalent" },
      { fr: "Étude du dossier académique", en: "Academic record review" },
      { fr: "Entretien de motivation", en: "Motivation interview" },
    ],
    duration: null,
    qualification: { fr: "Bachelor (premier cycle).", en: "Bachelor (undergraduate)." },
    awardingNote: {
      fr: "L'institution qui délivre le diplôme varie selon le programme : elle est indiquée sur chaque fiche.",
      en: "The awarding institution varies by program and is stated on each program page.",
    },
    pathways: {
      fr: "Peut ouvrir l'accès à un Master, selon les résultats et les conditions d'admission du programme visé.",
      en: "May give access to a Master, depending on results and the target program's requirements.",
    },
    ctaLabel: { fr: "Explorer les Bachelors", en: "Explore Bachelors" },
  },
  {
    id: "master",
    order: 4,
    abbr: "Master",
    status: "provisional",
    name: { fr: "Master", en: "Master" },
    short: {
      fr: "Se spécialiser et prendre des responsabilités.",
      en: "Specialize and step into leadership.",
    },
    long: {
      fr: "Le Master développe une expertise de haut niveau et prépare à des fonctions d'encadrement, de conseil ou d'entrepreneuriat.",
      en: "The Master builds advanced expertise and prepares you for management, consulting or entrepreneurial roles.",
    },
    audience: {
      fr: "Titulaires d'un Bachelor ou d'un diplôme équivalent, jeunes professionnels.",
      en: "Bachelor or equivalent degree holders, young professionals.",
    },
    requirements: [
      { fr: "Bachelor ou équivalent (Bac+3)", en: "Bachelor or equivalent (3-year degree)" },
      { fr: "Étude du dossier et entretien", en: "Application review and interview" },
    ],
    duration: null,
    qualification: { fr: "Master (deuxième cycle).", en: "Master (graduate)." },
    awardingNote: {
      fr: "L'institution qui délivre le diplôme varie selon le programme : elle est indiquée sur chaque fiche.",
      en: "The awarding institution varies by program and is stated on each program page.",
    },
    pathways: {
      fr: "Débouche sur l'insertion professionnelle ou, selon le profil, sur une poursuite d'études spécialisées.",
      en: "Leads to employment or, depending on profile, further specialized study.",
    },
    ctaLabel: { fr: "Explorer les Masters", en: "Explore Masters" },
  },
];

export const getCycle = (id: string) => cycles.find((c) => c.id === id);
