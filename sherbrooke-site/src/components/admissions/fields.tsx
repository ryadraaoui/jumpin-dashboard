"use client";

import Link from "next/link";
import { forwardRef, type ComponentProps, type ReactNode } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProgramOption = { slug: string; title: string; group: string };

export function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.82rem] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-[0.85rem] text-[#b3061c]">
          <AlertCircle aria-hidden className="size-3.5" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input"> & { invalid?: boolean; describedBy?: string }>(
  function Input({ invalid, describedBy, className, ...props }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn("input", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, ComponentProps<"select"> & { invalid?: boolean; describedBy?: string }>(
  function Select({ invalid, describedBy, className, ...props }, ref) {
    return <select ref={ref} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn("input", className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<"textarea">>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn("input", className)} {...props} />;
});

export function ProgramSelectOptions({ programs, undecided }: { programs: ProgramOption[]; undecided?: string }) {
  const groups = Array.from(new Set(programs.map((p) => p.group)));
  return (
    <>
      <option value="">{undecided ?? "—"}</option>
      {groups.map((g) => (
        <optgroup key={g} label={g}>
          {programs
            .filter((p) => p.group === g)
            .map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
        </optgroup>
      ))}
    </>
  );
}

/** Off-screen honeypot. Humans never see or fill it. */
export const Honeypot = forwardRef<HTMLInputElement, ComponentProps<"input">>(function Honeypot(props, ref) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Website
        <input ref={ref} type="text" tabIndex={-1} autoComplete="off" {...props} />
      </label>
    </div>
  );
});

export function ConsentField({
  id,
  text,
  privacyHref,
  privacyLabel,
  error,
  inputProps,
}: {
  id: string;
  text: string;
  privacyHref: string;
  privacyLabel: string;
  error?: string;
  inputProps: ComponentProps<"input">;
}) {
  return (
    <div>
      <div className="flex gap-3">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1 size-[18px] shrink-0 accent-[#101061]"
          {...inputProps}
        />
        <label htmlFor={id} className="text-[0.88rem] leading-relaxed text-muted">
          {text}{" "}
          <Link href={privacyHref} className="text-navy underline underline-offset-2">
            {privacyLabel}
          </Link>
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 pl-[30px] text-[0.85rem] text-[#b3061c]">
          <AlertCircle aria-hidden className="size-3.5" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}

export function SuccessPanel({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div role="status" tabIndex={-1} className="rounded-[24px] border border-line bg-lavender-soft p-8 outline-none">
      <CheckCircle2 aria-hidden className="size-7 text-navy" strokeWidth={1.5} />
      <p className="mt-4 text-[1.3rem] font-semibold tracking-[-0.02em] text-navy">{title}</p>
      <p className="mt-2 max-w-md leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function FormError({ text }: { text: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red/30 bg-[#fff5f6] px-4 py-3 text-[0.92rem] text-[#9b0518]">
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      {text}
    </p>
  );
}
