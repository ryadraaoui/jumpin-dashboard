"use client";

import Link from "next/link";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { domains, formats, languagesLabel } from "@/content/taxonomy";
import { loc, type Program } from "@/content/types";

/** Accessible comparison table (row headers + column headers + caption). */
export function ProgramComparison({
  lang,
  programs,
  cycleNames,
  onRemove,
}: {
  lang: Locale;
  programs: Program[];
  cycleNames: Record<string, string>;
  onRemove: (slug: string) => void;
}) {
  const t = getDictionary(lang);
  const tbc = <span className="italic text-muted">{t.common.toConfirm}</span>;
  const val = (v: string | null | undefined) => (v ? v : tbc);

  const rows: { label: string; render: (p: Program) => React.ReactNode }[] = [
    { label: t.catalogue.level, render: (p) => cycleNames[p.cycle] },
    { label: t.finder.domain, render: (p) => loc(domains[p.domain], lang) },
    { label: t.program.facts.duration, render: (p) => val(p.facts.durationLabel && loc(p.facts.durationLabel, lang)) },
    { label: t.program.facts.format, render: (p) => val(p.facts.format && loc(formats[p.facts.format], lang)) },
    { label: t.program.facts.campus, render: () => "Casablanca" },
    { label: t.program.facts.language, render: (p) => p.facts.languages.map((l) => loc(languagesLabel[l], lang)).join(", ") },
    { label: t.program.diplomaTitle, render: (p) => loc(p.diploma, lang) },
    { label: t.program.facts.awarding, render: (p) => val(p.awardingInstitution && loc(p.awardingInstitution, lang)) },
    { label: t.program.facts.tuition, render: (p) => val(p.facts.tuition && loc(p.facts.tuition, lang)) },
    { label: t.program.facts.intake, render: (p) => val(p.facts.nextIntake && loc(p.facts.nextIntake, lang)) },
  ];

  return (
    <div className="px-2 pb-6 pt-2 sm:px-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-[0.93rem]">
          <caption className="sr-only">{t.catalogue.compareTitle}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 p-4 align-bottom text-[0.75rem] font-medium uppercase tracking-[0.12em] text-muted">
                {t.catalogue.criteria}
              </th>
              {programs.map((p) => (
                <th key={p.slug} scope="col" className="p-4 align-bottom">
                  <span className="block text-[1.02rem] font-semibold leading-snug tracking-[-0.015em] text-navy">{loc(p.title, lang)}</span>
                  <span className="mt-2 flex gap-3 text-sm font-normal">
                    <Link href={localePath(lang, `/formations/${p.slug}`)} className="text-navy underline underline-offset-4">
                      {t.catalogue.details}
                    </Link>
                    <button type="button" onClick={() => onRemove(p.slug)} className="text-muted hover:text-navy">
                      {t.catalogue.remove}
                    </button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="border-t border-line p-4 align-top font-medium text-navy">
                  {r.label}
                </th>
                {programs.map((p) => (
                  <td key={p.slug} className="border-t border-line p-4 align-top text-[#3b3d52]">
                    {r.render(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
