import "server-only";
import type { NavProgramGroup, SearchEntry } from "@/components/layout/nav-types";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { loc } from "@/content/types";
import { domains } from "@/content/taxonomy";
import { getCycles, getPrograms } from "./cms";

export async function getNavData(lang: Locale) {
  const [cycles, programs] = await Promise.all([getCycles(), getPrograms()]);
  const t = getDictionary(lang);

  const groups: NavProgramGroup[] = cycles.map((c) => ({
    cycle: c.id,
    abbr: c.abbr,
    name: loc(c.name, lang),
    short: loc(c.short, lang),
    href: localePath(lang, `/formations?cycle=${c.id}`),
    programs: programs
      .filter((p) => p.cycle === c.id)
      .map((p) => ({ slug: p.slug, title: loc(p.title, lang), href: localePath(lang, `/formations/${p.slug}`) })),
  }));

  const pages: [string, string, string?][] = [
    [t.nav.programs, "/formations", t.catalogue.lead],
    [t.nav.pathways, "/diplomes-parcours", "DAEU AEC Bachelor Master"],
    [t.nav.studentLife, "/vie-etudiante", t.life.lead],
    [t.nav.admissions, "/admissions", t.admissions.lead],
    [t.nav.applyNow, "/admissions/candidater"],
    [t.nav.why, "/pourquoi-sherbrooke"],
    [t.nav.campus, "/campus", "Casablanca"],
    [t.nav.contact, "/contact", t.common.bookAppointment],
  ];

  const searchIndex: SearchEntry[] = [
    ...programs.map((p) => {
      const cycle = cycles.find((c) => c.id === p.cycle);
      return {
        kind: "program" as const,
        title: loc(p.title, lang),
        href: localePath(lang, `/formations/${p.slug}`),
        meta: `${cycle?.abbr ?? ""} · ${loc(domains[p.domain], lang)}`,
        keywords: `${loc(p.summary, lang)} ${p.skills.map((s) => loc(s, lang)).join(" ")}`,
      };
    }),
    ...pages.map(([title, path, meta]) => ({ kind: "page" as const, title, href: localePath(lang, path), meta })),
  ];

  return { groups, searchIndex };
}
