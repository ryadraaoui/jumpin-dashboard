import type { CampusImage, Testimonial } from "./types";

/**
 * Testimonials and campus photography are EMPTY on purpose: the brief forbids
 * stock or AI imagery presented as Sherbrooke students/premises. Sections that
 * depend on them render only once real, consented content is added in the CMS.
 */
export const testimonials: Testimonial[] = [];
export const campusImages: CampusImage[] = [];
