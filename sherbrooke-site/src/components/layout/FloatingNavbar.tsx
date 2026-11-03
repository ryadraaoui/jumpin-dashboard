"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClass } from "@/components/ui/Button";
import { getDictionary } from "@/i18n";
import { localePath, stripLocale, type Locale } from "@/i18n/config";
import type { BrandLogo } from "@/lib/brand";
import { track } from "@/lib/analytics/client";
import { motionTokens } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MegaMenu } from "./MegaMenu";
import { MobileNavigation } from "./MobileNavigation";
import { SearchDialog } from "./SearchDialog";
import type { NavProgramGroup, SearchEntry } from "./nav-types";

type MenuId = "school" | "programs" | "admissions";

export function FloatingNavbar({
  lang,
  logo,
  groups,
  searchIndex,
}: {
  lang: Locale;
  logo: BrandLogo;
  groups: NavProgramGroup[];
  searchIndex: SearchEntry[];
}) {
  const t = getDictionary(lang);
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const triggers = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});
  const baseId = useId();

  const href = (p: string) => localePath(lang, p);
  const current = stripLocale(pathname);
  const isActive = (p: string) => (p === "/" ? current === "/" : current === p || current.startsWith(`${p}/`));

  // Scroll state — passive listener, rAF-throttled.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 24));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Close everything on navigation.
  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  // Click outside + Escape for desktop menus.
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const id = openMenu;
        setOpenMenu(null);
        triggers.current[id]?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  // ⌘K / Ctrl+K opens search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const hoverOpen = useCallback((id: MenuId | null) => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpenMenu(id), id ? 90 : 160);
  }, []);

  const onTriggerKey = (id: MenuId) => (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpenMenu(id);
      window.setTimeout(() => {
        document.querySelector<HTMLElement>(`#${CSS.escape(`${baseId}-${id}`)} a`)?.focus();
      }, 20);
    }
  };

  const otherLang: Locale = lang === "fr" ? "en" : "fr";
  const switchHref = localePath(otherLang, current);

  const dropdowns: Record<"school" | "admissions", { label: string; desc: string; href: string }[]> = {
    school: [
      { label: t.nav.why, desc: t.nav.whyDesc, href: href("/pourquoi-sherbrooke") },
      { label: t.nav.campus, desc: t.nav.campusDesc, href: href("/campus") },
      { label: t.nav.contact, desc: t.nav.contactDesc, href: href("/contact") },
    ],
    admissions: [
      { label: t.nav.admissionsOverview, desc: t.nav.admissionsOverviewDesc, href: href("/admissions") },
      { label: t.nav.applyNow, desc: t.nav.applyNowDesc, href: href("/admissions/candidater") },
      { label: t.nav.appointment, desc: t.nav.appointmentDesc, href: href("/contact#rendez-vous") },
    ],
  };

  const topItem =
    "relative inline-flex h-11 items-center gap-1 rounded-full px-3.5 text-[0.94rem] font-medium tracking-[-0.01em] text-navy transition-colors duration-200 hover:bg-white/60 xl:px-4";
  const activeDot = "after:absolute after:bottom-1.5 after:left-1/2 after:h-[2px] after:w-4 after:-translate-x-1/2 after:rounded-full after:bg-red";

  const trigger = (id: MenuId, label: string, activePath: string[]) => (
    <button
      ref={(el) => {
        triggers.current[id] = el;
      }}
      type="button"
      aria-expanded={openMenu === id}
      aria-controls={`${baseId}-${id}`}
      onClick={() => setOpenMenu((m) => (m === id ? null : id))}
      onPointerEnter={() => hoverOpen(id)}
      onKeyDown={onTriggerKey(id)}
      className={cn(topItem, openMenu === id && "bg-white/70", activePath.some(isActive) && activeDot)}
    >
      {label}
      <ChevronDown
        aria-hidden
        strokeWidth={1.75}
        className={cn("size-3.5 transition-transform duration-200", openMenu === id && "rotate-180")}
      />
    </button>
  );

  return (
    <>
      <nav
        ref={navRef}
        aria-label={lang === "fr" ? "Navigation principale" : "Main navigation"}
        data-scrolled={scrolled || mobileOpen}
        className="floating-navbar"
        onPointerLeave={() => hoverOpen(null)}
      >
        {/* Left — brand */}
        <Link
          href={href("/")}
          className="flex min-w-0 shrink items-center rounded-full pr-2"
          aria-label={`Académie de Sherbrooke — ${t.common.home}`}
        >
          <BrandMark logo={logo} size={44} showName compact nameClassName={logo ? "hidden sm:flex lg:hidden xl:flex" : undefined} />
        </Link>

        {/* Center — desktop navigation */}
        <ul className="mx-auto hidden items-center gap-0.5 lg:flex">
          <li>
            {trigger("school", t.nav.school, ["/pourquoi-sherbrooke", "/campus", "/contact"])}
          </li>
          <li>
            {trigger("programs", t.nav.programs, ["/formations"])}
          </li>
          <li>
            <Link
              href={href("/diplomes-parcours")}
              onPointerEnter={() => hoverOpen(null)}
              className={cn(topItem, isActive("/diplomes-parcours") && activeDot)}
              aria-current={isActive("/diplomes-parcours") ? "page" : undefined}
            >
              {t.nav.pathways}
            </Link>
          </li>
          <li>
            <Link
              href={href("/vie-etudiante")}
              onPointerEnter={() => hoverOpen(null)}
              className={cn(topItem, isActive("/vie-etudiante") && activeDot)}
              aria-current={isActive("/vie-etudiante") ? "page" : undefined}
            >
              {t.nav.studentLife}
            </Link>
          </li>
          <li>
            {trigger("admissions", t.nav.admissions, ["/admissions"])}
          </li>
        </ul>

        {/* Right — utilities */}
        <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
          <Link
            href={switchHref}
            hrefLang={otherLang}
            lang={otherLang}
            className="hidden h-10 items-center rounded-full px-3 text-[0.82rem] font-medium tracking-[0.06em] text-navy transition-colors hover:bg-white/60 md:inline-flex"
            aria-label={t.common.switchTo}
          >
            <span className={lang === "fr" ? "text-navy" : "text-navy/45"}>FR</span>
            <span aria-hidden className="mx-1.5 h-3 w-px bg-navy/20" />
            <span className={lang === "en" ? "text-navy" : "text-navy/45"}>EN</span>
          </Link>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden size-11 place-items-center rounded-full text-navy transition-colors hover:bg-white/60 sm:grid"
            aria-label={t.common.search}
          >
            <Search aria-hidden className="size-[18px]" strokeWidth={1.75} />
          </button>
          <Link
            href={href("/admissions/candidater")}
            onClick={() => track("cta_click", { cta: "apply", surface: "navbar" })}
            className={buttonClass("primary", "sm", "ml-1 h-10 px-4 sm:h-11 sm:px-5 lg:h-12 lg:px-6")}
          >
            {t.common.apply}
          </Link>
          <button
            type="button"
            className="ml-1 grid size-11 place-items-center rounded-full text-navy transition-colors hover:bg-white/60 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls={`${baseId}-mobile`}
            aria-label={mobileOpen ? t.common.close : t.common.menu}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X aria-hidden className="size-5" strokeWidth={1.75} /> : <Menu aria-hidden className="size-5" strokeWidth={1.75} />}
          </button>
        </div>

        {/* Desktop panels */}
        <AnimatePresence>
          {openMenu && (
            <motion.div
              key={openMenu}
              id={`${baseId}-${openMenu}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: motionTokens.fast, ease: motionTokens.ease }}
              className="absolute left-1/2 top-[calc(100%+10px)] hidden -translate-x-1/2 lg:block"
              onPointerEnter={() => window.clearTimeout(hoverTimer.current)}
            >
              {openMenu === "programs" ? (
                <MegaMenu lang={lang} groups={groups} />
              ) : (
                <div className="w-[min(420px,calc(100vw-48px))] rounded-[24px] border border-line bg-white p-2 shadow-[0_24px_60px_-24px_rgba(16,16,97,0.22)]">
                  <ul>
                    {dropdowns[openMenu].map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="flex flex-col rounded-2xl px-4 py-3 transition-colors hover:bg-lavender-soft focus-visible:bg-lavender-soft"
                        >
                          <span className="text-[0.98rem] font-medium text-navy">{item.label}</span>
                          <span className="text-sm text-muted">{item.desc}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <MobileNavigation
        id={`${baseId}-mobile`}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        lang={lang}
        groups={groups}
        dropdowns={dropdowns}
        switchHref={switchHref}
        otherLang={otherLang}
        onSearch={() => {
          setMobileOpen(false);
          setSearchOpen(true);
        }}
      />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} lang={lang} index={searchIndex} />
    </>
  );
}
