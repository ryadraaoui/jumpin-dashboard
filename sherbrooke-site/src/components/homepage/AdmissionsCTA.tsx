import { ArrowRight } from "lucide-react";
import { TrackedLink } from "@/components/ui/TrackedLink";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Three conversion levels: info (low) → appointment/visit (medium) → apply (high). */
export function AdmissionsCTA({ lang, surface = "home" }: { lang: Locale; surface?: string }) {
  const t = getDictionary(lang);
  const items = [
    { cta: "info" as const, title: t.common.requestInfo, text: t.home.ctaInfo, href: "/contact#informations", strong: false },
    { cta: "appointment" as const, title: t.common.bookAppointment, text: t.home.ctaVisit, href: "/contact#rendez-vous", strong: false },
    { cta: "apply" as const, title: t.common.apply, text: t.home.ctaApply, href: "/admissions/candidater", strong: true },
  ];
  return (
    <section aria-labelledby="cta-title" className="section">
      <div className="container-site">
        <div className="reveal rounded-[32px] bg-navy px-6 py-14 text-white sm:px-12 sm:py-16 lg:px-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2.5 text-[0.78rem] font-medium uppercase tracking-[0.14em] text-white/70">
              <span aria-hidden className="h-px w-6 bg-red" />
              {t.home.ctaEyebrow}
            </p>
            <h2 id="cta-title" className="mt-5 font-serif text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[1.04] tracking-[-0.025em]">
              {t.home.ctaTitle}
            </h2>
            <p className="mt-5 text-[1.1rem] leading-relaxed text-white/70">{t.home.ctaLead}</p>
          </div>
          <ul className="mt-12 grid gap-3 md:grid-cols-3">
            {items.map((it) => (
              <li key={it.cta}>
                <TrackedLink
                  href={localePath(lang, it.href)}
                  event="cta_click"
                  props={{ cta: it.cta, surface }}
                  className={cn(
                    "group flex h-full flex-col justify-between gap-8 rounded-[22px] p-6 transition-colors duration-200",
                    it.strong ? "bg-red hover:bg-red-hover" : "bg-white/[0.06] ring-1 ring-white/12 hover:bg-white/[0.1]",
                  )}
                >
                  <span className={cn("text-[0.98rem] leading-relaxed", it.strong ? "text-white/90" : "text-white/70")}>{it.text}</span>
                  <span className="flex items-center justify-between text-[1.1rem] font-medium">
                    {it.title}
                    <ArrowRight aria-hidden strokeWidth={1.75} className="size-5 transition-transform group-hover:translate-x-[3px]" />
                  </span>
                </TrackedLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
