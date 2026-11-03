import type { Service } from "./types";

/**
 * The six student-service categories published on the current website.
 * Category names are preserved; descriptions are rewritten for clarity.
 *
 * ⚠ Room availability hours are deliberately NOT hardcoded: the previous
 * site's historical hours must be re-confirmed by the administration and
 * entered in the CMS (`hours`). Until then the UI says "Horaires communiqués
 * par l'administration".
 */
export const services: Service[] = [
  {
    id: "orientation",
    number: "01",
    status: "provisional",
    title: { fr: "Service d'orientation", en: "Guidance service" },
    summary: {
      fr: "Choisir le bon programme et construire un projet d'études cohérent.",
      en: "Choose the right program and build a coherent study plan.",
    },
    details: [
      { fr: "Entretien individuel pour clarifier vos objectifs", en: "One-to-one interview to clarify your goals" },
      { fr: "Présentation des cycles et des passerelles possibles", en: "Overview of cycles and possible pathways" },
      { fr: "Conseil sur la réorientation en cours de parcours", en: "Advice on changing direction during your studies" },
    ],
    howTo: { fr: "Sur rendez-vous, avant ou pendant votre formation.", en: "By appointment, before or during your studies." },
    contact: { label: { fr: "Prendre rendez-vous", en: "Book an appointment" }, href: "/contact#rendez-vous" },
  },
  {
    id: "etudiants",
    number: "02",
    status: "provisional",
    title: { fr: "Service aux étudiants", en: "Student services" },
    summary: {
      fr: "Un interlocuteur pour vos démarches administratives et la vie du campus.",
      en: "A point of contact for administrative matters and campus life.",
    },
    details: [
      { fr: "Attestations et documents administratifs", en: "Certificates and administrative documents" },
      { fr: "Suivi de l'inscription", en: "Enrolment follow-up" },
      { fr: "Information sur la vie étudiante", en: "Information on student life" },
    ],
    howTo: { fr: "Au secrétariat du campus, aux heures d'ouverture.", en: "At the campus office during opening hours." },
    contact: { label: { fr: "Contacter le campus", en: "Contact the campus" }, href: "/contact" },
  },
  {
    id: "pedagogique",
    number: "03",
    status: "provisional",
    title: { fr: "Service pédagogique", en: "Academic service" },
    summary: {
      fr: "Organisation des enseignements, calendrier et évaluations.",
      en: "Course organization, calendar and assessments.",
    },
    details: [
      { fr: "Emplois du temps et calendrier académique", en: "Timetables and academic calendar" },
      { fr: "Modalités d'évaluation", en: "Assessment arrangements" },
      { fr: "Suivi de la progression", en: "Progress monitoring" },
    ],
    howTo: { fr: "Auprès de la coordination pédagogique de votre programme.", en: "Through your program's academic coordination." },
    contact: null,
  },
  {
    id: "aide-pedagogique",
    number: "04",
    status: "provisional",
    title: { fr: "Service d'aide pédagogique", en: "Academic support" },
    summary: {
      fr: "Un soutien personnalisé lorsque vous en avez besoin.",
      en: "Personalised support when you need it.",
    },
    details: [
      { fr: "Accompagnement méthodologique", en: "Study-skills coaching" },
      { fr: "Séances de soutien ciblées", en: "Targeted support sessions" },
      { fr: "Aide à la préparation des évaluations", en: "Help preparing for assessments" },
    ],
    howTo: { fr: "Sur demande auprès de l'équipe pédagogique.", en: "On request from the teaching team." },
    contact: null,
  },
  {
    id: "professeurs",
    number: "05",
    status: "provisional",
    title: { fr: "Disponibilité des professeurs", en: "Faculty availability" },
    summary: {
      fr: "Échanger directement avec vos enseignants en dehors des cours.",
      en: "Talk directly with your instructors outside class.",
    },
    details: [
      { fr: "Créneaux de rencontre communiqués en début de session", en: "Office hours shared at the start of each term" },
      { fr: "Questions sur les cours, travaux et projets", en: "Questions on courses, assignments and projects" },
    ],
    howTo: { fr: "Selon les créneaux publiés par chaque enseignant.", en: "During each instructor's published slots." },
    contact: null,
    hours: null,
  },
  {
    id: "salles",
    number: "06",
    status: "provisional",
    title: { fr: "Disponibilité des salles", en: "Room availability" },
    summary: {
      fr: "Des espaces disponibles pour travailler seul ou en équipe.",
      en: "Spaces available for individual or group work.",
    },
    details: [
      { fr: "Salles accessibles en dehors des heures de cours", en: "Rooms open outside class hours" },
      { fr: "Travail en groupe et préparation de projets", en: "Group work and project preparation" },
    ],
    howTo: { fr: "Réservation auprès du service aux étudiants.", en: "Book through student services." },
    contact: null,
    hours: null,
  },
];
