"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ProvisionalNote } from "@/components/ui/Provisional";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { track } from "@/lib/analytics/client";
import { SuccessPanel, type ProgramOption } from "./fields";
import { InquiryForm } from "./InquiryForm";

type Provider = "calcom" | "calendly";

function detectProvider(url: string | undefined): { provider: Provider; url: URL } | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("cal.com")) return { provider: "calcom", url: u };
    if (u.hostname.endsWith("calendly.com")) return { provider: "calendly", url: u };
  } catch {
    /* invalid URL → fall back to request form */
  }
  return null;
}

/**
 * Appointment booking.
 * - With NEXT_PUBLIC_BOOKING_URL (Cal.com / Calendly): embeds real availability.
 *   `appointment_booking_success` fires ONLY on the provider's confirmed-booking
 *   message. The provider's own webhook should create/update the CRM record.
 * - Without it: an honest appointment REQUEST form (no fake time slots).
 */
export function AppointmentBooking({ lang, programs, defaultProgram }: { lang: Locale; programs: ProgramOption[]; defaultProgram?: string }) {
  const t = getDictionary(lang);
  const config = useMemo(() => detectProvider(process.env.NEXT_PUBLIC_BOOKING_URL), []);
  const [loaded, setLoaded] = useState(false);
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    if (!config || !loaded) return;
    const onMessage = (e: MessageEvent) => {
      if (!e.origin.endsWith(config.provider === "calcom" ? "cal.com" : "calendly.com")) return;
      const d = e.data as { originator?: string; type?: string; event?: string } | undefined;
      const ok =
        (config.provider === "calcom" && d?.originator === "CAL" && /^bookingSuccessful/.test(d.type ?? "")) ||
        (config.provider === "calendly" && d?.event === "calendly.event_scheduled");
      if (ok && !booked) {
        setBooked(true);
        track("appointment_booking_success", { provider: config.provider });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [config, loaded, booked]);

  if (!config) {
    return (
      <div className="space-y-6">
        <ProvisionalNote text={t.booking.fallbackNote} />
        <InquiryForm lang={lang} intent="appointment" programs={programs} defaultProgram={defaultProgram} surface="appointment" />
      </div>
    );
  }

  if (booked) return <SuccessPanel title={t.form.successTitle} text={t.booking.success} />;

  if (!loaded) {
    return (
      <div className="grid place-items-center rounded-[24px] border border-line bg-surface-2 px-6 py-14 text-center">
        <CalendarDays aria-hidden className="size-7 text-navy" strokeWidth={1.5} />
        <p className="mt-4 max-w-sm text-muted">{t.contact.appointmentLead}</p>
        <Button
          type="button"
          className="mt-6"
          onClick={() => {
            setLoaded(true);
            track("appointment_booking_start", { provider: config.provider });
          }}
        >
          {t.common.bookAppointment}
        </Button>
      </div>
    );
  }

  const src = new URL(config.url);
  if (config.provider === "calcom") src.searchParams.set("embed", "true");
  if (config.provider === "calendly") src.searchParams.set("embed_domain", window.location.hostname);

  return (
    <iframe
      src={src.toString()}
      title={t.contact.appointmentTitle}
      className="h-[720px] w-full rounded-[24px] border border-line"
      loading="lazy"
    />
  );
}
