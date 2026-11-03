# Content verification register

The live site (collegesherbrooke.com) was **not** crawled for this build, so no
official text, program list, logo file or photography was available. Rather than
invent institutional facts, the build follows these rules:

- Unknown values are `null`. The UI shows **« À confirmer »** and never shows a made-up figure.
- Every program, cycle, service and FAQ carries `status: "provisional"`. The UI shows a visible
  **« Contenu provisoire »** label until a reviewer switches it to `"verified"`.
- No stock or AI imagery is used. The hero uses a typographic panel, and the campus gallery
  shows an honest empty state until authentic photos are uploaded.

## To supply before launch

| Item | Where | Status |
|---|---|---|
| **Official seal**: SVG or transparent PNG (colour, plus a white version) | `public/brand/sherbrooke-seal.svg` and `sherbrooke-seal-white.svg` | ❌ missing; the navbar and footer show a typographic lockup until the file exists. No code change is needed. |
| Official navy / red values sampled from the seal | `src/app/globals.css` (`--brand-navy`, `--brand-red`) | ⚠ brief's suggested values |
| Exact list of programs (titles, slugs) | CMS → Formation | ⚠ 7 provisional entries |
| Duration, format and language per program | CMS → Formation → Faits clés | ⚠ typical values, marked "à confirmer" |
| Curriculum (actual units and courses) | CMS → Formation → Programme | ⚠ indicative modules, labelled "(indicatif)" |
| **Awarding institution per program** | CMS → Formation | ❌ null; must be documented per program |
| Tuition, mandatory fees, next intakes | CMS → Formation / Paramètres | ❌ null |
| Admission requirements per cycle and program | CMS → Cycle / Formation | ⚠ generic |
| Address, phone, WhatsApp, email, opening hours | CMS → Paramètres du site | ❌ null (WhatsApp buttons appear automatically once set) |
| Student service details, faculty and room hours | CMS → Service aux étudiants | ⚠ six categories kept; hours null |
| Actual admissions procedure (4 steps) | `src/i18n/fr.ts` → `admissions.steps` | ⚠ guidance steps from the brief |
| Campus photography (authentic, with permissions) | CMS → Photo du campus | ❌ none |
| Testimonials (with written consent) | CMS → Témoignage | ❌ none; the section stays hidden until one exists |
| Privacy policy (Law 09-08 / CNDP declaration) | `/confidentialite` | ⚠ provisional draft |
| Legacy URL inventory for 301 redirects | `redirects.config.ts` | ❌ to export from Search Console |
| English translations of CMS content | CMS `en` fields | ⚠ drafted; review by a native speaker |
