import "server-only";
import type { ProgramOption } from "@/components/admissions/fields";
import { loc } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { getCycles, getPrograms } from "@/lib/cms";

export async function getProgramOptions(lang: Locale): Promise<ProgramOption[]> {
  const [programs, cycles] = await Promise.all([getPrograms(), getCycles()]);
  return programs.map((p) => {
    const c = cycles.find((x) => x.id === p.cycle);
    return { slug: p.slug, title: loc(p.title, lang), group: c ? `${c.abbr} — ${loc(c.name, lang)}` : p.cycle };
  });
}
