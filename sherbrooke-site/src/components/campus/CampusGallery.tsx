"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { loc, type CampusImage } from "@/content/types";
import { cn } from "@/lib/utils";

/**
 * Asymmetric editorial grid + accessible full-screen viewer.
 * Only renders authentic photos supplied via the CMS; otherwise an
 * intentional empty state (no stock / AI substitutes).
 */
export function CampusGallery({ lang, images }: { lang: Locale; images: CampusImage[] }) {
  const t = getDictionary(lang);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setIndex((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, images.length]);

  if (!images.length) {
    return (
      <div className="grid min-h-[280px] place-items-center rounded-[28px] border border-dashed border-line-strong bg-surface-2 px-6 py-16 text-center">
        <p className="max-w-md text-[1.02rem] leading-relaxed text-muted">{t.campus.galleryEmpty}</p>
      </div>
    );
  }

  const spans = ["md:col-span-7 md:row-span-2", "md:col-span-5", "md:col-span-5", "md:col-span-4", "md:col-span-8"];
  const current = index !== null ? images[index] : null;

  return (
    <>
      <ul className="grid auto-rows-[220px] gap-3 md:grid-cols-12 md:auto-rows-[260px]">
        {images.map((img, i) => (
          <li key={img.src} className={cn("group relative overflow-hidden rounded-[22px] bg-surface-2", spans[i % spans.length])}>
            <figure className="h-full">
              <Image
                src={img.src}
                alt={loc(img.alt, lang)}
                fill
                sizes="(min-width: 768px) 60vw, 100vw"
                className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.025]"
              />
              {img.caption && (
                <figcaption className="absolute inset-x-3 bottom-3 w-fit max-w-[calc(100%-4rem)] rounded-full bg-white/90 px-3 py-1.5 text-[0.82rem] text-navy backdrop-blur">
                  {loc(img.caption, lang)}
                </figcaption>
              )}
            </figure>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/90 text-navy opacity-90 backdrop-blur transition-opacity hover:opacity-100"
              aria-label={`${t.campus.viewFull} — ${loc(img.alt, lang)}`}
            >
              <Maximize2 aria-hidden className="size-4" strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={index !== null} onClose={() => setIndex(null)} title={t.campus.galleryTitle} closeLabel={t.common.close} variant="fullscreen" hideTitle>
        {current && (
          <figure className="flex h-full flex-col items-center justify-center gap-4 p-4 sm:p-12">
            <div className="relative h-[78vh] w-full">
              <Image src={current.src} alt={loc(current.alt, lang)} fill sizes="100vw" className="object-contain" />
            </div>
            <figcaption className="text-center text-sm text-white/80" aria-live="polite">
              {current.caption ? loc(current.caption, lang) : loc(current.alt, lang)} · {(index ?? 0) + 1}/{images.length}
            </figcaption>
            {images.length > 1 && (
              <div className="flex gap-2">
                <button type="button" onClick={() => setIndex((i) => ((i ?? 0) - 1 + images.length) % images.length)} className="grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label={t.common.previous}>
                  <ChevronLeft aria-hidden className="size-5" />
                </button>
                <button type="button" onClick={() => setIndex((i) => ((i ?? 0) + 1) % images.length)} className="grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label={t.common.next}>
                  <ChevronRight aria-hidden className="size-5" />
                </button>
              </div>
            )}
          </figure>
        )}
      </Dialog>
    </>
  );
}
