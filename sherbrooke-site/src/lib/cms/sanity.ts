import "server-only";

/**
 * Minimal Sanity GROQ client (no SDK dependency). Enabled when
 * SANITY_PROJECT_ID is set. Reads the *published* perspective only, so
 * drafts awaiting review never reach the public site.
 */
export const sanityEnabled = Boolean(process.env.SANITY_PROJECT_ID);

export async function groq<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  const projectId = process.env.SANITY_PROJECT_ID as string;
  const dataset = process.env.SANITY_DATASET || "production";
  const version = process.env.SANITY_API_VERSION || "2025-01-01";
  const url = new URL(`https://${projectId}.apicdn.sanity.io/v${version}/data/query/${dataset}`);
  url.searchParams.set("query", query);
  url.searchParams.set("perspective", "published");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set("$" + key, JSON.stringify(value));
  }

  const res = await fetch(url, {
    headers: process.env.SANITY_READ_TOKEN
      ? { Authorization: `Bearer ${process.env.SANITY_READ_TOKEN}` }
      : {},
    next: { revalidate: 300, tags: ["cms"] },
  });
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status}`);
  const json = (await res.json()) as { result: T };
  return json.result;
}
