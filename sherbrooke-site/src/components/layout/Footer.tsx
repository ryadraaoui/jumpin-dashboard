import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import type { BrandLogo } from "@/lib/brand";
import { loc, type SiteSettings } from "@/content/types";

export function Footer({ lang, logo, settings }: { lang: Locale; logo: BrandLogo; settings: SiteSettings }) {
  const t = getDictionary(lang);
  const h = (p: string) => localePath(lang, p);
  const cols = [
    {
      title: t.footer.explore,
      links: [
        [t.nav.programs, "/formations"],
        [t.nav.pathways, "/diplomes-parcours"],
        [t.nav.studentLife, "/vie-etudiante"],
      ],
    },
    {
      title: t.footer.admissions,
      links: [
        [t.nav.admissionsOverview, "/admissions"],
        [t.nav.applyNow, "/admissions/candidater"],
        [t.common.bookAppointment, "/contact#rendez-vous"],
        [t.common.requestInfo, "/contact"],
      ],
    },
    {
      title: t.footer.school,
      links: [
        [t.nav.why, "/pourquoi-sherbrooke"],
        [t.nav.campus, "/campus"],
        [t.nav.contact, "/contact"],
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t border-line bg-surface-2">
      <div className="container-site grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)] md:py-20">
        <div className="max-w-sm">
          <BrandMark logo={logo} size={56} />
          <p className="mt-5 text-[0.95rem] leading-relaxed text-muted">{t.footer.tagline}</p>
          <address className="mt-6 space-y-1 text-[0.95rem] not-italic text-navy">
            <p>
              {settings.city}, {settings.country}
            </p>
            {settings.address && <p>{loc(settings.address, lang)}</p>}
            {settings.phone && (
              <p>
                <a className="hover:underline" href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                  {settings.phone}
                </a>
              </p>
            )}
            {settings.email && (
              <p>
                <a className="hover:underline" href={`mailto:${settings.email}`}>
                  {settings.email}
                </a>
              </p>
            )}
            {!settings.phone && !settings.email && <p className="text-sm italic text-muted">{t.footer.pending}</p>}
          </address>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-[0.75rem] font-medium uppercase tracking-[0.14em] text-navy/60">{c.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([label, path]) => (
                <li key={path}>
                  <Link href={h(path)} className="text-[0.95rem] text-navy transition-colors hover:text-red">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-site flex flex-col gap-3 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.name}. {t.footer.rights}
          </p>
          <div className="flex items-center gap-5">
            <Link href={h("/confidentialite")} className="hover:text-navy">
              {t.footer.legal}
            </Link>
            <Link href={localePath(lang === "fr" ? "en" : "fr", "/")} hrefLang={lang === "fr" ? "en" : "fr"} className="hover:text-navy">
              {t.common.switchTo}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
