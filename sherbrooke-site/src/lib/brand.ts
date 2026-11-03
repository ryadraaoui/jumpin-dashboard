import "server-only";
import fs from "node:fs";
import path from "node:path";

export type BrandLogo = { src: string } | null;

/**
 * Resolves the OFFICIAL Sherbrooke seal from /public/brand.
 * We never draw a substitute crest: when the file is absent, the UI falls
 * back to a typographic lockup of the institution's name.
 *
 * Accepted file names (first match wins):
 *   sherbrooke-seal.svg | sherbrooke-seal.png              (colour, light backgrounds)
 *   sherbrooke-seal-white.svg | sherbrooke-seal-white.png  (white, dark backgrounds)
 */
function find(names: string[]): BrandLogo {
  const dir = path.join(process.cwd(), "public", "brand");
  for (const name of names) {
    if (fs.existsSync(path.join(dir, name))) return { src: `/brand/${name}` };
  }
  return null;
}

export function getBrandLogos() {
  return {
    color: find(["sherbrooke-seal.svg", "sherbrooke-seal.png"]),
    white: find(["sherbrooke-seal-white.svg", "sherbrooke-seal-white.png"]),
  };
}
