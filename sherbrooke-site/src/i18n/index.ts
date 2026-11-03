import fr from "./fr";
import en from "./en";
import type { Locale } from "./config";

export type { Dictionary } from "./fr";
export const getDictionary = (lang: Locale) => (lang === "en" ? en : fr);
