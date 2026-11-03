# Académie de Sherbrooke — Campus Casablanca · Website

Public website and admissions platform. Next.js 15 (App Router) · React 19 · TypeScript ·
Tailwind CSS v4 · Motion · Lucide · React Hook Form + Zod.

> Lives in its own folder so the existing studio dashboard at the repository root is untouched.

## Run

```bash
cd sherbrooke-site
npm install
cp .env.example .env.local   # then fill in values
npm run dev                  # http://localhost:3100
npm run build && npm start   # production
```

## Site map

| URL (FR, canonical) | EN | Page |
|---|---|---|
| `/` | `/en` | Home: hero, program finder, featured programs, academic journey, why Sherbrooke, services, conversion block |
| `/formations` | `/en/formations` | Catalogue: filters (sidebar or mobile sheet), shareable URL, back/forward, compare up to 3 |
| `/formations/[slug]` | `/en/formations/[slug]` | Program page: key facts, sticky section nav, curriculum accordion, summary card, mobile sticky CTA |
| `/diplomes-parcours` | … | Animated journey plus each cycle, and a comparison table |
| `/vie-etudiante` | … | Six student services (expandable, deep-linkable via `#id`) |
| `/admissions` | … | Steps timeline, requirements, documents, intakes, FAQ, inquiry form |
| `/admissions/candidater` | … | 3-step pre-application, or an external portal if configured |
| `/campus` | … | Gallery with full-screen viewer (renders authentic photos only), location, visit CTA |
| `/pourquoi-sherbrooke` | … | L'École |
| `/contact` | … | Appointment booking plus information request |
| `/admin` | — | Admissions back-office (Basic auth): funnel, reporting, lead detail and follow-up |

## Architecture

```
src/
  app/[lang]/…          public pages (server components; FR rewritten from /, EN under /en)
  app/admin/…           back-office (own root layout, protected by middleware)
  app/api/leads         lead intake API (validation, anti-spam, dedupe, idempotency)
  components/layout     FloatingNavbar, MegaMenu, MobileNavigation, SearchDialog, Footer
  components/homepage   Hero, ProgramFinder, FeaturedPrograms, WhySherbrooke, ServicesPreview, AdmissionsCTA
  components/journey    AcademicJourney (signature component)
  components/programs   ProgramCard, ProgramCatalogue, ProgramComparison, SectionNav, MobileStickyCTA
  components/admissions InquiryForm, AppointmentBooking, ApplicationFlow, ApplicationSteps
  components/ui         Button, Accordion, Dialog, SectionHeading, PageHeader, Provisional, BrandMark…
  content/              local content (CMS fallback): programs, cycles, services, settings, FAQ
  i18n/                 fr.ts (source) / en.ts (typed against fr)
  lib/cms               content access layer (local, or Sanity when SANITY_PROJECT_ID is set)
  lib/leads             lead store adapters: file | supabase | webhook (CRM)
  lib/analytics         typed event catalogue + dataLayer client + UTM attribution
  lib/motion.ts         motion tokens
sanity/schemas          CMS schema (programs, cycles, services, settings, FAQ, photos, testimonials, news, events)
db/schema.sql           Postgres table + RLS + funnel view for LEADS_STORE=supabase
docs/                   ANALYTICS.md, CONTENT_STATUS.md (what must be verified before launch)
```

Pages are server-rendered or statically generated. Client components are used only for
interactivity (navbar, finder, catalogue, journey, forms, accordions).

## Key behaviours

- **Navbar**: a fixed lavender glass pill (with an opaque fallback without `backdrop-filter`).
  It goes from 76 to 64 px on scroll. Mega menu and dropdowns support click, hover (fine
  pointers only), ↓ to enter, Esc to close with focus returned to the trigger, and click
  outside. ⌘K / Ctrl+K opens search.
- **Motion**: the hero entrance is CSS-only, so the LCP text is never JS-gated. Section reveals
  only hide content once `<html class="js">` is set, so everything is visible without JS and to
  crawlers. `prefers-reduced-motion` disables movement.
- **Forms never fake success**: the UI shows success only when `/api/leads` confirms it stored
  the lead. Protections: server-side Zod validation, honeypot, a 2.5 s minimum fill time,
  per-IP rate limit, an idempotency key (double-click safe) and 24 h duplicate detection.
  Program slugs are checked against the catalogue. If no store is configured in production,
  the API returns 503.
- **Booking**: set `NEXT_PUBLIC_BOOKING_URL` (Cal.com or Calendly) to embed real availability.
  `appointment_booking_success` fires only on the provider's confirmation. Without it, an honest
  appointment-request form is shown.
- **Lead stages**: New → Contacted → Qualified → Appointment booked → Applied → Admitted →
  Enrolled, plus Lost / Withdrawn / Unqualified. Each lead stores program, source/UTM, advisor,
  follow-up date, contact history and the exact consent text and time.
- **SEO**: per-page metadata, canonical + `hreflang` (fr-MA / en / x-default), `sitemap.xml`
  with alternates, `robots.txt` (blocks everything outside production), JSON-LD
  (EducationalOrganization, Course, BreadcrumbList, ItemList, FAQPage). `/fr/*` redirects to
  `/*`. Legacy 301s go in `redirects.config.ts`.

## Before launch

See **docs/CONTENT_STATUS.md**. In particular: add the official seal to `public/brand/`, and
validate every program and its awarding institution, tuition and intakes. Provide real contact
details and photos, and map legacy URLs.
