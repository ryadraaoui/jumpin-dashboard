import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { envelopeSchema, leadSchema } from "@/lib/validation/lead";
import { getLeadStore } from "@/lib/leads/store";
import type { Lead } from "@/lib/leads/types";
import { getDictionary } from "@/i18n";
import { getPrograms } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_FILL_MS = 2500; // bots submit instantly
const DUPLICATE_WINDOW_H = 24;

/* Fixed-window rate limit per IP (per server instance). For multi-instance
   deployments, put a shared limiter (e.g. Upstash, WAF rule) in front. */
const hits = new Map<string, { count: number; reset: number }>();
function rateLimited(ip: string, limit = 5, windowMs = 10 * 60_000) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const envelope = envelopeSchema.safeParse(body);
  if (!envelope.success) {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }
  const { website, startedAt, idempotencyKey, attribution, page } = envelope.data;

  // Honeypot / timing trap: answer like a success-shaped refusal so bots learn nothing,
  // but do NOT store anything and do not report a lead.
  if (website || Date.now() - startedAt < MIN_FILL_MS) {
    return NextResponse.json({ ok: false, error: "rejected" }, { status: 422 });
  }

  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] = issue.message;
    return NextResponse.json({ ok: false, error: "validation", fields }, { status: 400 });
  }
  const input = parsed.data;

  // Program must exist in the catalogue (prevents arbitrary values reaching the CRM).
  if (input.programSlug) {
    const known = (await getPrograms()).some((p) => p.slug === input.programSlug);
    if (!known) {
      return NextResponse.json({ ok: false, error: "validation", fields: { programSlug: "program" } }, { status: 400 });
    }
  }

  const store = getLeadStore();
  if (!store) {
    console.error("[leads] No lead store configured — refusing submission (see .env.example).");
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }

  try {
    // Double-click / retry protection.
    const replay = await store.findByIdempotencyKey(idempotencyKey);
    if (replay) return NextResponse.json({ ok: true, id: replay.id, duplicate: true });

    const phoneDigits = input.phone.replace(/\D/g, "");
    const dedupeKey = hash(`${input.intent}|${phoneDigits}|${input.programSlug || ""}`);
    const since = new Date(Date.now() - DUPLICATE_WINDOW_H * 3600_000).toISOString();
    const duplicate = await store.findRecentDuplicate(dedupeKey, since);
    if (duplicate) return NextResponse.json({ ok: true, id: duplicate.id, duplicate: true });

    const now = new Date().toISOString();
    const lead: Lead = {
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      intent: input.intent,
      status: input.intent === "application" ? "applied" : "new",
      fullName: input.fullName,
      phone: input.phone,
      email: input.email || null,
      programSlug: input.programSlug || null,
      message: input.message || null,
      preferredSlot: input.preferredSlot || null,
      educationLevel: input.educationLevel || null,
      preferredIntake: input.preferredIntake || null,
      locale: input.locale,
      source: { ...attribution, page },
      consent: {
        given: true,
        at: now,
        text: getDictionary(input.locale).form.consent,
        ipHash: hash(`${ip}|${process.env.ADMIN_PASSWORD || "salt"}`).slice(0, 24),
      },
      assignedAdvisor: null,
      followUpAt: null,
      history: [],
      idempotencyKey,
      dedupeKey,
    };

    await store.create(lead);
    return NextResponse.json({ ok: true, id: lead.id, duplicate: false }, { status: 201 });
  } catch (err) {
    console.error("[leads] store failure", err);
    return NextResponse.json({ ok: false, error: "store_failed" }, { status: 502 });
  }
}
