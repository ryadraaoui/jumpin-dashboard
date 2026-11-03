/** Serializable navigation data computed on the server and passed to the client navbar. */
export type NavProgramGroup = {
  cycle: string;
  abbr: string;
  name: string;
  short: string;
  href: string;
  programs: { slug: string; title: string; href: string }[];
};

export type SearchEntry = {
  kind: "program" | "page";
  title: string;
  href: string;
  meta?: string;
  keywords?: string;
};
