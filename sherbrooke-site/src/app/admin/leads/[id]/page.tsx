import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getLeadStore } from "@/lib/leads/store";
import { leadStatuses, statusLabels, type ContactEvent, type LeadStatus } from "@/lib/leads/types";
import { getPrograms } from "@/lib/cms";

export const dynamic = "force-dynamic";

async function actor() {
  const auth = (await headers()).get("authorization") || "";
  try {
    return atob(auth.replace(/^Basic\s+/i, "")).split(":")[0] || "admin";
  } catch {
    return "admin";
  }
}

async function updateLead(formData: FormData) {
  "use server";
  const store = getLeadStore();
  if (!store?.readable) throw new Error("Lead store not readable");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as LeadStatus;
  const kind = String(formData.get("kind") || "note") as ContactEvent["kind"];
  const note = String(formData.get("note") || "").trim().slice(0, 2000);
  const followUp = String(formData.get("followUpAt") || "");
  const who = await actor();
  await store.update(
    id,
    {
      status: leadStatuses.includes(status) ? status : undefined,
      assignedAdvisor: String(formData.get("assignedAdvisor") || "").trim().slice(0, 80),
      followUpAt: followUp ? new Date(followUp).toISOString() : "",
      note: note ? { author: who, kind, text: note } : undefined,
    },
    who,
  );
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin");
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = getLeadStore();
  if (!store?.readable) notFound();
  const [lead, programs] = await Promise.all([store.get(id), getPrograms()]);
  if (!lead) notFound();
  const program = programs.find((p) => p.slug === lead.programSlug);

  const rows: [string, string | null][] = [
    ["Téléphone", lead.phone],
    ["E-mail", lead.email],
    ["Formation", program?.title.fr ?? lead.programSlug],
    ["Type", lead.intent],
    ["Niveau d'études", lead.educationLevel],
    ["Rentrée souhaitée", lead.preferredIntake],
    ["Disponibilités", lead.preferredSlot],
    ["Langue", lead.locale],
    ["Créée le", new Date(lead.createdAt).toLocaleString("fr-FR")],
    ["Source", Object.entries(lead.source).map(([k, v]) => `${k}=${v}`).join(" · ") || "direct"],
    ["Consentement", `${new Date(lead.consent.at).toLocaleString("fr-FR")} — « ${lead.consent.text} »`],
  ];

  return (
    <div className="space-y-8">
      <Link href="/admin" className="text-sm text-muted hover:text-navy">
        ← Toutes les demandes
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-navy">{lead.fullName}</h1>
        <span className="rounded-full bg-lavender px-3 py-1 text-sm font-medium text-navy">{statusLabels[lead.status]}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="card p-6">
          <h2 className="t-h3">Informations</h2>
          <dl className="mt-4 divide-y divide-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-3 sm:grid-cols-[170px_1fr]">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="break-words text-sm text-navy">{v || "—"}</dd>
              </div>
            ))}
          </dl>
          {lead.message && (
            <div className="mt-4 rounded-xl bg-surface-2 p-4 text-sm leading-relaxed text-navy">
              <p className="mb-1 text-xs uppercase tracking-[0.1em] text-muted">Message</p>
              {lead.message}
            </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="t-h3">Suivi</h2>
          <form action={updateLead} className="mt-4 space-y-4">
            <input type="hidden" name="id" value={lead.id} />
            <div>
              <label className="label" htmlFor="status">
                Statut
              </label>
              <select id="status" name="status" defaultValue={lead.status} className="input">
                {leadStatuses.map((s) => (
                  <option key={s} value={s}>
                    {statusLabels[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="assignedAdvisor">
                  Conseiller
                </label>
                <input id="assignedAdvisor" name="assignedAdvisor" defaultValue={lead.assignedAdvisor ?? ""} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="followUpAt">
                  Date de relance
                </label>
                <input id="followUpAt" name="followUpAt" type="date" defaultValue={lead.followUpAt?.slice(0, 10) ?? ""} className="input" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
              <div>
                <label className="label" htmlFor="kind">
                  Contact
                </label>
                <select id="kind" name="kind" className="input">
                  <option value="note">Note</option>
                  <option value="call">Appel</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">E-mail</option>
                  <option value="meeting">Rendez-vous</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="note">
                  Compte rendu
                </label>
                <textarea id="note" name="note" rows={3} className="input" />
              </div>
            </div>
            <button className="h-12 rounded-full bg-navy px-6 text-sm font-medium text-white">Enregistrer</button>
          </form>

          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Historique</h3>
          <ol className="mt-3 space-y-3">
            {[...lead.history].reverse().map((h, i) => (
              <li key={i} className="rounded-xl border border-line p-3 text-sm">
                <p className="text-xs text-muted">
                  {new Date(h.at).toLocaleString("fr-FR")} · {h.author} · {h.kind}
                </p>
                <p className="mt-1 text-navy">{h.text}</p>
              </li>
            ))}
            {lead.history.length === 0 && <li className="text-sm text-muted">Aucun échange enregistré.</li>}
          </ol>
        </section>
      </div>
    </div>
  );
}
