# Official brand assets

Drop the **original** Académie de Sherbrooke seal here. Use the exact file supplied
by the school; never use a redrawn or approximated crest.

| File name | Use |
|---|---|
| `sherbrooke-seal.svg` (or `.png`, transparent, ≥ 512 px) | Navbar, footer, structured-data logo (light backgrounds) |
| `sherbrooke-seal-white.svg` (or `.png`) | Dark backgrounds |

The site detects these files at build time (`src/lib/brand.ts`). After adding them,
redeploy. Until then, a typographic lockup of the institution's name is shown.
