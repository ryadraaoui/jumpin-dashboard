import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { FloatingNavbar } from "@/components/layout/FloatingNavbar";
import { Footer } from "@/components/layout/Footer";
import { AnalyticsBootstrap } from "@/components/layout/AnalyticsBootstrap";
import { RevealObserver } from "@/components/ui/RevealObserver";
import { JsonLd } from "@/components/ui/JsonLd";
import { getDictionary } from "@/i18n";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { getBrandLogos } from "@/lib/brand";
import { getSettings } from "@/lib/cms";
import { getNavData } from "@/lib/nav";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(isLocale(lang) ? lang : "fr");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.meta.siteTitle, template: `%s · Académie de Sherbrooke` },
    description: t.meta.siteDescription,
    applicationName: "Académie de Sherbrooke",
    formatDetection: { telephone: false },
    robots: { index: true, follow: true },
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  const t = getDictionary(lang);
  const logos = getBrandLogos();
  const [settings, nav] = await Promise.all([getSettings(), getNavData(lang)]);

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": ["EducationalOrganization", "CollegeOrUniversity"],
    name: settings.name,
    alternateName: "Académie de Sherbrooke — Campus Casablanca",
    url: absoluteUrl("/"),
    ...(logos.color ? { logo: absoluteUrl(logos.color.src) } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: settings.city,
      addressCountry: "MA",
    },
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
  };

  return (
    <html lang={lang === "fr" ? "fr-MA" : "en"} suppressHydrationWarning>
      <head>
        {/* Marks JS availability before paint so reveal effects never hide content without JS. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[2000] focus:rounded-full focus:bg-navy focus:px-5 focus:py-3 focus:text-white"
        >
          {t.common.skip}
        </a>
        <FloatingNavbar lang={lang} logo={logos.color} groups={nav.groups} searchIndex={nav.searchIndex} />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer lang={lang} logo={logos.color} settings={settings} />
        <RevealObserver />
        <AnalyticsBootstrap />
        <JsonLd data={orgJsonLd} />
      </body>
    </html>
  );
}
