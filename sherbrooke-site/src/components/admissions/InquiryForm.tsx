"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { track } from "@/lib/analytics/client";
import { leadSchema, type LeadInput } from "@/lib/validation/lead";
import { ConsentField, Field, FormError, Honeypot, Input, ProgramSelectOptions, Select, SuccessPanel, Textarea, type ProgramOption } from "./fields";
import { useLeadSubmit } from "./useLeadSubmit";

type Intent = "inquiry" | "appointment";

/**
 * Lead form for the two lower commitment levels:
 *   - inquiry      → "Demander des informations"
 *   - appointment  → appointment REQUEST (used when no booking provider is configured)
 */
export function InquiryForm({
  lang,
  intent = "inquiry",
  programs,
  defaultProgram = "",
  surface,
}: {
  lang: Locale;
  intent?: Intent;
  programs: ProgramOption[];
  defaultProgram?: string;
  surface: string;
}) {
  const t = getDictionary(lang);
  const uid = useId();
  const started = useRef(false);
  const successRef = useRef<HTMLDivElement>(null);
  const { state, submit, reset } = useLeadSubmit();
  const formName = intent === "appointment" ? "appointment_request" : "inquiry";

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset: resetForm,
    formState: { errors },
  } = useForm<LeadInput & { website?: string }>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      intent,
      fullName: "",
      phone: "",
      email: "",
      programSlug: programs.some((p) => p.slug === defaultProgram) ? defaultProgram : "",
      message: "",
      preferredSlot: "",
      consent: false as unknown as true,
      locale: lang,
      website: "",
    },
    shouldFocusError: true,
  });

  const onStart = () => {
    if (started.current) return;
    started.current = true;
    track("inquiry_form_start", { form: formName, surface });
    if (intent === "appointment") track("appointment_booking_start", { provider: "request_form" });
  };

  const onValid = async (values: LeadInput & { website?: string }) => {
    const result = await submit(values);
    if (result.kind === "success") {
      track("inquiry_form_submit", { form: formName, program_slug: values.programSlug || undefined, duplicate: result.duplicate });
    } else if (result.kind === "error" && result.fields) {
      for (const [field, key] of Object.entries(result.fields)) {
        const name = (field === "programSlug" ? "programSlug" : field) as keyof LeadInput;
        setError(name, { message: key });
      }
      const first = Object.keys(result.fields)[0] as keyof LeadInput | undefined;
      if (first) setFocus(first);
    }
  };

  useEffect(() => {
    if (state.kind === "success") successRef.current?.querySelector<HTMLElement>("[role=status]")?.focus();
  }, [state.kind]);

  const err = (name: keyof typeof t.form.errors | string | undefined) =>
    name ? ((t.form.errors as Record<string, string>)[name] ?? t.form.required) : undefined;

  if (state.kind === "success") {
    return (
      <div ref={successRef}>
        <SuccessPanel
          title={t.form.successTitle}
          text={state.duplicate ? t.form.duplicateText : intent === "appointment" ? t.form.appointmentSuccess : t.form.successText}
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                reset();
                resetForm();
                started.current = false;
              }}
            >
              {t.form.another}
            </Button>
          }
        />
      </div>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const describe = (n: string, hasHint = false) =>
    errors[n as keyof typeof errors] ? `${id(n)}-error` : hasHint ? `${id(n)}-hint` : undefined;

  return (
    <form noValidate onSubmit={handleSubmit(onValid)} onFocus={onStart} className="relative space-y-5" aria-describedby={state.kind === "error" ? id("form-error") : undefined}>
      <Honeypot {...register("website")} />
      <input type="hidden" {...register("intent")} />
      <input type="hidden" {...register("locale")} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("fullName")} label={t.form.fullName} error={err(errors.fullName?.message)}>
          <Input id={id("fullName")} autoComplete="name" invalid={!!errors.fullName} describedBy={describe("fullName")} {...register("fullName")} />
        </Field>
        <Field id={id("phone")} label={t.form.phone} hint={t.form.phoneHint} error={err(errors.phone?.message)}>
          <Input
            id={id("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+212 6…"
            invalid={!!errors.phone}
            describedBy={describe("phone", true)}
            {...register("phone")}
          />
        </Field>
      </div>
      <Field id={id("email")} label={t.form.emailOptional} error={err(errors.email?.message)}>
        <Input id={id("email")} type="email" autoComplete="email" invalid={!!errors.email} describedBy={describe("email")} {...register("email")} />
      </Field>
      <Field id={id("programSlug")} label={t.form.program} error={err(errors.programSlug?.message)}>
        <Select id={id("programSlug")} invalid={!!errors.programSlug} describedBy={describe("programSlug")} {...register("programSlug")}>
          <ProgramSelectOptions programs={programs} undecided={t.form.programUndecided} />
        </Select>
      </Field>
      {intent === "appointment" && (
        <Field id={id("preferredSlot")} label={t.form.preferredSlot}>
          <Input id={id("preferredSlot")} placeholder={t.form.preferredSlotPlaceholder} {...register("preferredSlot")} />
        </Field>
      )}
      <Field id={id("message")} label={t.form.message}>
        <Textarea id={id("message")} rows={4} {...register("message")} />
      </Field>
      <ConsentField
        id={id("consent")}
        text={t.form.consent}
        privacyHref={localePath(lang, "/confidentialite")}
        privacyLabel={t.form.privacyLink}
        error={err(errors.consent?.message)}
        inputProps={register("consent")}
      />

      {state.kind === "error" && state.code !== "validation" && (
        <div id={id("form-error")}>
          <FormError
            text={state.code === "rate_limited" ? t.form.errorRate : state.code === "unavailable" ? t.form.errorUnavailable : t.form.errorGeneric}
          />
        </div>
      )}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={state.kind === "sending"} aria-busy={state.kind === "sending"}>
        {state.kind === "sending" ? t.form.sending : intent === "appointment" ? t.form.submitAppointment : t.form.submit}
      </Button>
    </form>
  );
}
