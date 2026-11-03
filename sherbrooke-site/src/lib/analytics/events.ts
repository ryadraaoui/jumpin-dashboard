/**
 * Analytics event catalogue — see docs/ANALYTICS.md for the convention.
 *
 * Convention: snake_case `object_action`. Properties never contain personal
 * data (no name, phone, email, free-text message). "*_submit" / "*_success"
 * events fire ONLY after the backend confirmed the operation.
 */
export type AnalyticsEvents = {
  program_search: { query?: string; cycle?: string; domain?: string; format?: string; results: number; surface: "home" | "catalogue" | "search" };
  program_view: { program_slug: string; cycle: string };
  program_compare: { program_slugs: string[]; count: number };
  inquiry_form_start: { form: "inquiry" | "appointment_request"; surface: string };
  inquiry_form_submit: { form: "inquiry" | "appointment_request"; program_slug?: string; duplicate: boolean };
  appointment_booking_start: { provider: "calcom" | "calendly" | "request_form" };
  appointment_booking_success: { provider: "calcom" | "calendly" };
  application_start: { program_slug?: string; mode: "internal" | "external" };
  application_submit: { program_slug?: string };
  whatsapp_click: { surface: string };
  cta_click: { cta: "apply" | "appointment" | "info"; surface: string };
};

export type AnalyticsEventName = keyof AnalyticsEvents;
