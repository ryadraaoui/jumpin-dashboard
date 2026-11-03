"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { track } from "@/lib/analytics/client";
import { motionTokens } from "@/lib/motion";
import { leadSchema, type LeadInput } from "@/lib/validation/lead";
import { cn } from "@/lib/utils";
import { ConsentField, Field, FormError, Honeypot, Input, ProgramSelectOptions, Select, SuccessPanel, Textarea, type ProgramOption } from "./fields";
import { useLeadSubmit } from "./useLeadSubmit";

type Values = LeadInput & { website?: string };
const STEP_FIELDS: (keyof Values)[][] = [["programSlug"], ["educationLevel", "preferredIntake"], ["fullName", "phone", "email", "consent"]];

/** Built-in 3-step pre-application (used when no external application portal is configured). */
export function ApplicationFlow({
  lang,
  programs,
  defaultProgram = "",
  intakes,
}: {
  lang: Locale;
  programs: ProgramOption[];
  defaultProgram?: string;
  intakes: string[];
}) {
  const t = getDictionary(lang);
  const reduce = useReducedMotion();
  const uid = useId();
  const [step, setStep] = useState(0);
  const started = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const { state, submit } = useLeadSubmit();

  const {
    register,
    handleSubmit,
    trigger,
    setError,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      intent: "application",
      programSlug: programs.some((p) => p.slug === defaultProgram) ? defaultProgram : "",
      educationLevel: "",
      preferredIntake: "asap",
      fullName: "",
      phone: "",
      email: "",
      message: "",
      consent: false as unknown as true,
      locale: lang,
      website: "",
    },
  });

  const program = programs.find((p) => p.slug === watch("programSlug"));

  const begin = () => {
    if (started.current) return;
    started.current = true;
    track("application_start", { program_slug: watch("programSlug") || undefined, mode: "internal" });
  };

  useEffect(() => {
    if (step > 0) stepHeading.current?.focus();
  }, [step]);

  const next = async () => {
    const ok = await trigger(STEP_FIELDS[step] as (keyof Values)[]);
    if (ok) setStep((s) => Math.min(s + 1, 2));
  };

  const onValid = async (values: Values) => {
    const result = await submit(values);
    if (result.kind === "success") {
      track("application_submit", { program_slug: values.programSlug || undefined });
    } else if (result.kind === "error" && result.fields) {
      for (const [f, key] of Object.entries(result.fields)) setError(f as keyof Values, { message: key });
      const firstStep = STEP_FIELDS.findIndex((fs) => fs.some((f) => result.fields && f in result.fields));
      if (firstStep >= 0) setStep(firstStep);
    }
  };

  const err = (k?: string) => (k ? ((t.form.errors as Record<string, string>)[k] ?? t.form.required) : undefined);
  const id = (n: string) => `${uid}-${n}`;
  const steps = [t.apply.stepProgram, t.apply.stepProfile, t.apply.stepContact];

  if (state.kind === "success") {
    return (
      <SuccessPanel
        title={t.apply.successTitle}
        text={state.duplicate ? t.form.duplicateText : t.apply.successText}
        action={
          <ButtonLink href={localePath(lang, "/")} variant="secondary" size="sm">
            {t.common.home}
          </ButtonLink>
        }
      />
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onValid)} onFocus={begin} className="relative">
      <Honeypot {...register("website")} />

      {/* Progress */}
      <ol className="mb-10 grid grid-cols-3 gap-2" aria-label={t.apply.eyebrow}>
        {steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <div className={cn("h-[3px] rounded-full transition-colors duration-300", i <= step ? "bg-navy" : "bg-lavender")} />
            <p className={cn("mt-3 text-[0.85rem] font-medium", i === step ? "text-navy" : "text-muted")}>
              <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span> · {label}
            </p>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.fieldset
          key={step}
          initial={reduce ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -12 }}
          transition={{ duration: motionTokens.normal, ease: motionTokens.ease }}
          className="space-y-5"
        >
          <legend className="sr-only">{steps[step]}</legend>
          <h2 ref={stepHeading} tabIndex={-1} className="t-h3 outline-none">
            {steps[step]}
          </h2>

          {step === 0 && (
            <>
              <Field id={id("program")} label={t.form.program} error={err(errors.programSlug?.message)}>
                <Select id={id("program")} invalid={!!errors.programSlug} describedBy={errors.programSlug ? `${id("program")}-error` : undefined} {...register("programSlug")}>
                  <ProgramSelectOptions programs={programs} undecided="—" />
                </Select>
              </Field>
              {program && <p className="text-sm text-muted">{program.group}</p>}
            </>
          )}

          {step === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id={id("level")} label={t.apply.level}>
                <Select id={id("level")} {...register("educationLevel")}>
                  <option value="">—</option>
                  {Object.entries(t.apply.levels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id={id("intake")} label={t.apply.intakeQuestion}>
                <Select id={id("intake")} {...register("preferredIntake")}>
                  <option value="asap">{t.apply.intakeAny}</option>
                  {intakes.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id={id("message")} label={t.form.message} className="sm:col-span-2">
                <Textarea id={id("message")} rows={4} {...register("message")} />
              </Field>
            </div>
          )}

          {step === 2 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id={id("name")} label={t.form.fullName} error={err(errors.fullName?.message)}>
                  <Input id={id("name")} autoComplete="name" invalid={!!errors.fullName} describedBy={errors.fullName ? `${id("name")}-error` : undefined} {...register("fullName")} />
                </Field>
                <Field id={id("phone")} label={t.form.phone} hint={t.form.phoneHint} error={err(errors.phone?.message)}>
                  <Input
                    id={id("phone")}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    invalid={!!errors.phone}
                    describedBy={errors.phone ? `${id("phone")}-error` : `${id("phone")}-hint`}
                    {...register("phone")}
                  />
                </Field>
              </div>
              <Field id={id("email")} label={t.form.emailOptional} error={err(errors.email?.message)}>
                <Input id={id("email")} type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} />
              </Field>
              <ConsentField
                id={id("consent")}
                text={t.form.consent}
                privacyHref={localePath(lang, "/confidentialite")}
                privacyLabel={t.form.privacyLink}
                error={err(errors.consent?.message)}
                inputProps={register("consent")}
              />
            </>
          )}
        </motion.fieldset>
      </AnimatePresence>

      {state.kind === "error" && state.code !== "validation" && (
        <div className="mt-6">
          <FormError text={state.code === "rate_limited" ? t.form.errorRate : state.code === "unavailable" ? t.form.errorUnavailable : t.form.errorGeneric} />
        </div>
      )}

      <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
        <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} className={cn(step === 0 && "invisible")}>
          {t.common.previous}
        </Button>
        {step < 2 ? (
          <Button type="button" variant="navy" onClick={next} arrow>
            {t.common.next}
          </Button>
        ) : (
          <Button type="submit" disabled={state.kind === "sending"} aria-busy={state.kind === "sending"}>
            {state.kind === "sending" ? t.form.sending : t.form.submitApply}
          </Button>
        )}
      </div>
    </form>
  );
}
