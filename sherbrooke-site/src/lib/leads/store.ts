import "server-only";
import { createHmac } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { statusLabels, type Lead, type LeadPatch, type LeadStore } from "./types";

function applyPatch(lead: Lead, patch: LeadPatch, actor: string): Lead {
  const now = new Date().toISOString();
  const next: Lead = { ...lead, history: [...lead.history], updatedAt: now };
  if (patch.status && patch.status !== lead.status) {
    next.history.push({
      at: now,
      author: actor,
      kind: "status",
      text: `${statusLabels[lead.status]} → ${statusLabels[patch.status]}`,
    });
    next.status = patch.status;
  }
  if (patch.assignedAdvisor !== undefined) next.assignedAdvisor = patch.assignedAdvisor || null;
  if (patch.followUpAt !== undefined) next.followUpAt = patch.followUpAt || null;
  if (patch.note?.text) next.history.push({ ...patch.note, at: now });
  return next;
}

/* ── File store: local development or a single server with a persistent disk ── */
class FileLeadStore implements LeadStore {
  readonly readable = true;
  private file = path.join(process.cwd(), ".data", "leads.json");
  private queue: Promise<unknown> = Promise.resolve();

  private async read(): Promise<Lead[]> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8")) as Lead[];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }
  }
  private async write(leads: Lead[]) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(leads, null, 2), { mode: 0o600 });
    await fs.rename(tmp, this.file);
  }
  /** Serialise writes so concurrent submissions can't clobber each other. */
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  create(lead: Lead) {
    return this.exclusive(async () => {
      const leads = await this.read();
      leads.push(lead);
      await this.write(leads);
    });
  }
  async findByIdempotencyKey(key: string) {
    return (await this.read()).find((l) => l.idempotencyKey === key) ?? null;
  }
  async findRecentDuplicate(dedupeKey: string, sinceIso: string) {
    return (await this.read()).find((l) => l.dedupeKey === dedupeKey && l.createdAt >= sinceIso) ?? null;
  }
  async list() {
    return (await this.read()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async get(id: string) {
    return (await this.read()).find((l) => l.id === id) ?? null;
  }
  update(id: string, patch: LeadPatch, actor: string) {
    return this.exclusive(async () => {
      const leads = await this.read();
      const i = leads.findIndex((l) => l.id === id);
      if (i === -1) return null;
      leads[i] = applyPatch(leads[i], patch, actor);
      await this.write(leads);
      return leads[i];
    });
  }
}

/* ── Supabase (Postgres via PostgREST). Table schema: db/schema.sql ── */
class SupabaseLeadStore implements LeadStore {
  readonly readable = true;
  private base = `${process.env.SUPABASE_URL!.replace(/\/$/, "")}/rest/v1/leads`;
  private headers = {
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY!}`,
    "Content-Type": "application/json",
  };

  private async q(query: string): Promise<Lead[]> {
    const res = await fetch(`${this.base}?${query}`, { headers: this.headers, cache: "no-store" });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    const rows = (await res.json()) as { data: Lead }[];
    return rows.map((r) => r.data);
  }
  async create(lead: Lead) {
    const res = await fetch(this.base, {
      method: "POST",
      headers: { ...this.headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        id: lead.id,
        created_at: lead.createdAt,
        status: lead.status,
        idempotency_key: lead.idempotencyKey,
        dedupe_key: lead.dedupeKey,
        data: lead,
      }),
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  }
  async findByIdempotencyKey(key: string) {
    return (await this.q(`select=data&idempotency_key=eq.${encodeURIComponent(key)}&limit=1`))[0] ?? null;
  }
  async findRecentDuplicate(dedupeKey: string, sinceIso: string) {
    return (
      (await this.q(
        `select=data&dedupe_key=eq.${encodeURIComponent(dedupeKey)}&created_at=gte.${encodeURIComponent(sinceIso)}&limit=1`,
      ))[0] ?? null
    );
  }
  list() {
    return this.q(`select=data&order=created_at.desc&limit=2000`);
  }
  async get(id: string) {
    return (await this.q(`select=data&id=eq.${encodeURIComponent(id)}&limit=1`))[0] ?? null;
  }
  async update(id: string, patch: LeadPatch, actor: string) {
    const current = await this.get(id);
    if (!current) return null;
    const next = applyPatch(current, patch, actor);
    const res = await fetch(`${this.base}?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...this.headers, Prefer: "return=minimal" },
      body: JSON.stringify({ status: next.status, data: next }),
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    return next;
  }
}

/* ── Existing CRM via signed webhook (write-only) ── */
class WebhookLeadStore implements LeadStore {
  readonly readable = false;
  async create(lead: Lead) {
    const body = JSON.stringify(lead);
    const headers: Record<string, string> = { "Content-Type": "application/json", "Idempotency-Key": lead.idempotencyKey };
    if (process.env.CRM_WEBHOOK_SECRET) {
      headers["X-Signature"] = createHmac("sha256", process.env.CRM_WEBHOOK_SECRET).update(body).digest("hex");
    }
    const res = await fetch(process.env.CRM_WEBHOOK_URL!, { method: "POST", headers, body });
    if (!res.ok) throw new Error(`CRM webhook ${res.status}`);
  }
  async findByIdempotencyKey() {
    return null;
  }
  async findRecentDuplicate() {
    return null;
  }
  async list() {
    return [];
  }
  async get() {
    return null;
  }
  async update() {
    return null;
  }
}

let instance: LeadStore | null | undefined;

/** Returns null when no storage is configured — callers must NOT fake success. */
export function getLeadStore(): LeadStore | null {
  if (instance !== undefined) return instance;
  const mode = process.env.LEADS_STORE || (process.env.NODE_ENV === "production" ? "" : "file");
  if (mode === "supabase" && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    instance = new SupabaseLeadStore();
  } else if (mode === "webhook" && process.env.CRM_WEBHOOK_URL) {
    instance = new WebhookLeadStore();
  } else if (mode === "file") {
    instance = new FileLeadStore();
  } else {
    instance = null;
  }
  return instance;
}
