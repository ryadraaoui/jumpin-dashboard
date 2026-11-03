"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import type { NavProgramGroup } from "./nav-types";

export function MegaMenu({ lang, groups }: { lang: Locale; groups: NavProgramGroup[] }) {
  const t = getDictionary(lang);
  return (
    <div className="w-[min(1080px,calc(100vw-64px))] overflow-hidden rounded-[28px] border border-line bg-white shadow-[0_30px_70px_-30px_rgba(16,16,97,0.25)]">
      <div className="grid grid-cols-[1fr_repeat(4,minmax(0,1fr))] gap-0">
        <div className="flex flex-col justify-between border-r border-line bg-surface-2 p-7">
          <div>
            <p className="t-eyebrow text-[0.7rem]">{t.nav.megaTitle}</p>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{t.nav.megaIntro}</p>
          </div>
          <Link
            href={localePath(lang, "/formations")}
            className="group mt-8 inline-flex items-center gap-2 text-[0.95rem] font-medium text-navy"
          >
            {t.nav.megaAll}
            <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform group-hover:translate-x-[3px]" />
          </Link>
        </div>
        {groups.map((g) => (
          <div key={g.cycle} className="p-6">
            <Link href={g.href} className="group block rounded-xl">
              <span className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-red">{g.abbr}</span>
              <span className="mt-1 block text-[0.98rem] font-semibold leading-snug tracking-[-0.01em] text-navy group-hover:underline group-hover:decoration-navy/30 group-hover:underline-offset-4">
                {g.name}
              </span>
            </Link>
            <ul className="mt-4 space-y-0.5">
              {g.programs.length === 0 && <li className="text-sm text-muted">{t.nav.noPrograms}</li>}
              {g.programs.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={p.href}
                    className="-mx-2 block rounded-lg px-2 py-1.5 text-[0.9rem] leading-snug text-[#3b3d52] transition-colors hover:bg-lavender-soft hover:text-navy"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
