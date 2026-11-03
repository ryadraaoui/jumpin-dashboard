import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc, type Cycle } from "@/content/types";

/**
 * Split hero. Entrance is pure CSS (no JS gating of the LCP element).
 * The right column is a typographic panel until authentic campus
 * photography is supplied — we do not substitute stock or AI imagery.
 */
export function Hero({ lang, cycles }: { lang: Locale; cycles: Cycle[] }) {
  const t = getDictionary(lang);
  return (
    <section className="relative pt-32 sm:pt-36 lg:pt-44">
      <div className="container-site grid items-center gap-12 lg:grid-cols-[1.08fr_1fr] lg:gap-16 xl:gap-24">
        <div className="max-w-2xl">
          <p className="t-eyebrow enter flex items-center gap-2.5" style={{ ["--d" as string]: "0ms" }}>
            <span aria-hidden className="h-px w-6 bg-red" />
            {t.home.eyebrow}
          </p>
          <h1 className="t-display enter mt-6" style={{ ["--d" as string]: "90ms" }}>
            {t.home.title}
          </h1>
          <p className="t-lead enter mt-7 max-w-xl" style={{ ["--d" as string]: "220ms" }}>
            {t.home.lead}
          </p>
          <div className="enter mt-10 flex flex-col gap-3 sm:flex-row" style={{ ["--d" as string]: "340ms" }}>
            <ButtonLink href={localePath(lang, "/formations")} size="lg" arrow>
              {t.common.discoverPrograms}
            </ButtonLink>
            <ButtonLink href={localePath(lang, "/contact#rendez-vous")} size="lg" variant="secondary">
              {t.common.bookAppointment}
            </ButtonLink>
          </div>
        </div>

        <div className="enter-media relative" style={{ ["--d" as string]: "260ms" }}>
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-lavender-soft p-7 sm:p-10">
            {/* hairline grid — quiet texture, no imagery */}
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.5]">
              <defs>
                <pattern id="hero-grid" width="56" height="56" patternUnits="userSpaceOnUse">
                  <path d="M56 0H0V56" fill="none" stroke="#101061" strokeOpacity="0.06" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#hero-grid)" />
            </svg>
            <div className="relative flex min-h-[340px] flex-col justify-between gap-10 sm:min-h-[460px]">
              <div className="flex items-start justify-between gap-6">
                <p className="text-[0.75rem] font-medium uppercase tracking-[0.18em] text-navy/70">{t.home.heroPanelLabel}</p>
                <p className="text-right text-[0.75rem] font-medium uppercase tracking-[0.18em] text-navy/50">33.57° N · 7.59° W</p>
              </div>
              <p className="font-serif text-[clamp(3.2rem,7vw,6.2rem)] leading-[0.95] tracking-[-0.03em] text-navy">
                Casa<span className="italic text-navy/80">blanca</span>
                <span className="text-red">.</span>
              </p>
              <div>
                <p className="mb-3 text-sm text-muted">{t.home.heroPanelCycles}</p>
                <ul className="divide-y divide-navy/10 border-y border-navy/10">
                  {cycles.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={localePath(lang, `/formations?cycle=${c.id}`)}
                        className="group flex items-center justify-between gap-4 py-3"
                      >
                        <span className="flex items-baseline gap-4">
                          <span className="w-24 shrink-0 text-[0.95rem] font-semibold text-navy">{c.abbr}</span>
                          <span className="hidden text-[0.92rem] text-muted sm:inline">{loc(c.short, lang)}</span>
                        </span>
                        <ArrowUpRight
                          aria-hidden
                          strokeWidth={1.5}
                          className="size-4 text-navy/40 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
