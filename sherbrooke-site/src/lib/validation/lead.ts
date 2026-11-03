import { z } from "zod";

/** Shared between the client form (UX) and the API route (authoritative). */
export const leadIntents = ["inquiry", "appointment", "application"] as const;
export type LeadIntent = (typeof leadIntents)[number];

const phoneRegex = /^\+?[0-9\s().-]{8,20}$/;

export const leadSchema = z
  .object({
    intent: z.enum(leadIntents),
    fullName: z.string().trim().min(3, "fullName").max(120, "fullName"),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, "phone")
      .refine((v) => v.replace(/\D/g, "").length >= 9, "phone"),
    email: z.union([z.literal(""), z.string().trim().email("email").max(160)]).optional(),
    programSlug: z.string().trim().max(120).optional().or(z.literal("")),
    message: z.string().trim().max(2000).optional().or(z.literal("")),
    preferredSlot: z.string().trim().max(200).optional().or(z.literal("")),
    educationLevel: z.string().trim().max(40).optional().or(z.literal("")),
    preferredIntake: z.string().trim().max(80).optional().or(z.literal("")),
    consent: z.literal(true, { message: "consent" }),
    locale: z.enum(["fr", "en"]).default("fr"),
  })
  .superRefine((v, ctx) => {
    if (v.intent === "application" && !v.programSlug) {
      ctx.addIssue({ code: "custom", path: ["programSlug"], message: "program" });
    }
  });

export type LeadInput = z.input<typeof leadSchema>;
export type LeadPayload = z.output<typeof leadSchema>;

/** Anti-spam + attribution envelope, validated server-side only. */
export const envelopeSchema = z.object({
  website: z.string().max(0).optional().or(z.literal("")), // honeypot
  startedAt: z.number().int().positive(),
  idempotencyKey: z.string().uuid(),
  attribution: z
    .object({
      utm_source: z.string().max(200).optional(),
      utm_medium: z.string().max(200).optional(),
      utm_campaign: z.string().max(200).optional(),
      utm_term: z.string().max(200).optional(),
      utm_content: z.string().max(200).optional(),
      gclid: z.string().max(200).optional(),
      fbclid: z.string().max(200).optional(),
      landing_page: z.string().max(300).optional(),
      referrer: z.string().max(300).optional(),
    })
    .partial()
    .default({}),
  page: z.string().max(300).optional(),
});
