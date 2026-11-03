/**
 * Permanent (301/308) redirects from the CURRENT collegesherbrooke.com URLs
 * to the new information architecture — preserves SEO equity at launch.
 *
 * ⚠ The legacy URL inventory has not been exported yet. Before go-live:
 *   1. Export every indexed URL (Google Search Console → Pages, or a crawl).
 *   2. Map each one below to its new destination.
 *   3. Run `npm run build` and verify with `curl -I <old-url>`.
 *
 * Format: { source: "/ancienne-page", destination: "/formations", permanent: true }
 */
type Redirect = { source: string; destination: string; permanent: boolean };

const legacyRedirects: Redirect[] = [
  // Canonical locale: French lives at the root, so /fr/* collapses to /*.
  { source: "/fr", destination: "/", permanent: true },
  { source: "/fr/:path*", destination: "/:path*", permanent: true },
];

export default legacyRedirects;
