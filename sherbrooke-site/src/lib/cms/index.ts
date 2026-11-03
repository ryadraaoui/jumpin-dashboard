import "server-only";
import { cache } from "react";
import { cycles as localCycles } from "@/content/cycles";
import { programs as localPrograms } from "@/content/programs";
import { services as localServices } from "@/content/services";
import { settings as localSettings } from "@/content/settings";
import { admissionsFaqs as localFaqs } from "@/content/faqs";
import { testimonials as localTestimonials, campusImages as localImages } from "@/content/testimonials";
import type { CampusImage, Cycle, Faq, Program, Service, SiteSettings, Testimonial } from "@/content/types";
import { groq, sanityEnabled } from "./sanity";

/**
 * Content access layer. Pages read content only through these functions,
 * never by importing src/content directly, so switching to the CMS (Sanity)
 * needs no component changes.
 */
async function fromCms<T>(query: string, fallback: T): Promise<T> {
  if (!sanityEnabled) return fallback;
  try {
    const result = await groq<T | null>(query);
    return (result ?? fallback) as T;
  } catch (err) {
    console.error("[cms] falling back to local content:", err);
    return fallback;
  }
}

export const getPrograms = cache(
  (): Promise<Program[]> =>
    fromCms(`*[_type == "program"] | order(cycleOrder asc, title.fr asc)`, localPrograms),
);

export const getProgram = cache(
  async (slug: string) => (await getPrograms()).find((p) => p.slug === slug) ?? null,
);

export const getCycles = cache(
  (): Promise<Cycle[]> => fromCms(`*[_type == "cycle"] | order(order asc)`, localCycles),
);

export const getServices = cache(
  (): Promise<Service[]> => fromCms(`*[_type == "studentService"] | order(number asc)`, localServices),
);

export const getSettings = cache(
  (): Promise<SiteSettings> => fromCms(`*[_type == "siteSettings"][0]`, localSettings),
);

export const getAdmissionsFaqs = cache(
  (): Promise<Faq[]> =>
    fromCms(`*[_type == "faq" && category == "admissions"] | order(order asc)`, localFaqs),
);

export const getTestimonials = cache(
  (): Promise<Testimonial[]> =>
    fromCms(`*[_type == "testimonial" && consentOnFile == true]`, localTestimonials),
);

export const getCampusImages = cache(
  (): Promise<CampusImage[]> => fromCms(`*[_type == "campusImage"] | order(order asc)`, localImages),
);

export async function getFeaturedPrograms(): Promise<Program[]> {
  return (await getPrograms()).filter((p) => p.featured).slice(0, 4);
}
