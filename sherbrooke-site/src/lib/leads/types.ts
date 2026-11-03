import type { LeadIntent } from "@/lib/validation/lead";

export const leadStages = [
  "new",
  "contacted",
  "qualified",
  "appointment_booked",
  "applied",
  "admitted",
  "enrolled",
] as const;
export const leadOutcomes = ["lost", "withdrawn", "unqualified"] as const;
export const leadStatuses = [...leadStages, ...leadOutcomes] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export const statusLabels: Record<LeadStatus, string> = {
  new: "Nouveau",
  contacted: "Contacté",
  qualified: "Qualifié",
  appointment_booked: "Rendez-vous fixé",
  applied: "Candidature",
  admitted: "Admis",
  enrolled: "Inscrit",
  lost: "Perdu",
  withdrawn: "Désisté",
  unqualified: "Non qualifié",
};

export type ContactEvent = {
  at: string;
  author: string;
  kind: "note" | "call" | "whatsapp" | "email" | "meeting" | "status";
  text: string;
};

export type Lead = {
  id: string;
  createdAt: string;
  updatedAt: string;
  intent: LeadIntent;
  status: LeadStatus;
  fullName: string;
  phone: string;
  email: string | null;
  programSlug: string | null;
  message: string | null;
  preferredSlot: string | null;
  educationLevel: string | null;
  preferredIntake: string | null;
  locale: "fr" | "en";
  source: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
    gclid?: string;
    fbclid?: string;
    landing_page?: string;
    referrer?: string;
    page?: string;
  };
  consent: { given: true; at: string; text: string; ipHash: string };
  assignedAdvisor: string | null;
  followUpAt: string | null;
  history: ContactEvent[];
  idempotencyKey: string;
  dedupeKey: string;
};

export type LeadPatch = Partial<Pick<Lead, "status" | "assignedAdvisor" | "followUpAt">> & {
  note?: Omit<ContactEvent, "at">;
};

export interface LeadStore {
  /** Whether the admin back-office can read leads from this store. */
  readonly readable: boolean;
  create(lead: Lead): Promise<void>;
  findByIdempotencyKey(key: string): Promise<Lead | null>;
  findRecentDuplicate(dedupeKey: string, sinceIso: string): Promise<Lead | null>;
  list(): Promise<Lead[]>;
  get(id: string): Promise<Lead | null>;
  update(id: string, patch: LeadPatch, actor: string): Promise<Lead | null>;
}
