import Link from "next/link";
import { getLeadStore } from "@/lib/leads/store";
import { leadOutcomes, leadStages, leadStatuses, statusLabels, type LeadStatus } from "@/lib/leads/types";
import { getPrograms } from "@/lib/cms";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const intentLabels = { inquiry: "Information", appointment: "Rendez-vous", application: "Pré-candidature" } as const;

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const store = getLeadStore();
  if (!store || !store.readable) {
    return (
      <div className="card p-8">
        <h1 className="t-h3">Aucun stockage consultable</h1>
        <p className="t-body mt-2">
          Configurez <code>LEADS_STORE=file</code> (développement) ou <code>LEADS_STORE=supabase</code> pour consulter les demandes ici. En mode
          <code> webhook</code>, les demandes sont consultées dans le CRM.
        </p>
      </div>
    );
  }

  const [all, programs] = await Promise.all([store.list(), getPrograms()]);
  const programName = (slug: string | null) => (slug ? (programs.find((p) => p.slug === slug)?.title.fr ?? slug) : "—");
  const status = leadStatuses.includes(sp.status as LeadStatus) ? (sp.status as LeadStatus) : null;
  const q = (sp.q || "").toLowerCase().trim();
  const leads = all.filter(
    (l) =>
      (!status || l.status === status) &&
      (!q || `${l.fullName} ${l.phone} ${l.email ?? ""} ${programName(l.programSlug)}`.toLowerCase().includes(q)),
  );

  const counts = Object.fromEntries(leadStatuses.map((s) => [s, all.filter((l) => l.status === s).length])) as Record<LeadStatus, number>;
  const now = new Date().toISOString();
  const overdue = all.filter((l) => l.followUpAt && l.followUpAt < now && !leadOutcomes.includes(l.status as (typeof leadOutcomes)[number]) && l.status !== "enrolled").length;
  const last30 = all.filter((l) => l.createdAt > new Date(Date.now() - 30 * 864e5).toISOString()).length;
  const bySource = Object.entries(
    all.reduce<Record<string, number>>((acc, l) => {
      const k = l.source.utm_source || (l.source.referrer ? "référent" : "direct");
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const byProgram = Object.entries(
    all.reduce<Record<string, number>>((acc, l) => {
      const k = programName(l.programSlug);
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const enrolled = counts.enrolled;
  const conv = all.length ? ((enrolled / all.length) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-navy">Demandes &amp; candidatures</h1>
          <p className="mt-1 text-muted">Données privées — ne jamais exporter hors des outils autorisés.</p>
        </div>
      </div>

      <section aria-label="Indicateurs" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total", String(all.length)],
          ["30 derniers jours", String(last30)],
          ["Relances en retard", String(overdue)],
          ["Taux d'inscription", `${conv} %`],
        ].map(([k, v]) => (
          <div key={k} className="card p-5">
            <p className="text-sm text-muted">{k}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-navy">{v}</p>
          </div>
        ))}
      </section>

      <section aria-label="Entonnoir" className="card overflow-x-auto p-5">
        <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-muted">Entonnoir</h2>
        <ol className="mt-4 flex min-w-[720px] gap-2">
          {leadStages.map((s) => (
            <li key={s} className="flex-1">
              <Link href={`/admin?status=${s}`} className={cn("block rounded-xl border p-3 hover:bg-lavender-soft", status === s ? "border-navy" : "border-line")}>
                <span className="block text-xs text-muted">{statusLabels[s]}</span>
                <span className="text-xl font-semibold tabular-nums text-navy">{counts[s]}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted">
          Issues :{" "}
          {leadOutcomes.map((s, i) => (
            <span key={s}>
              {i > 0 && " · "}
              <Link href={`/admin?status=${s}`} className="underline underline-offset-2">
                {statusLabels[s]} ({counts[s]})
              </Link>
            </span>
          ))}
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {[
          ["Par source", bySource],
          ["Par formation", byProgram],
        ].map(([title, rows]) => (
          <section key={title as string} className="card p-5">
            <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-muted">{title as string}</h2>
            <ul className="mt-3 divide-y divide-line">
              {(rows as [string, number][]).slice(0, 8).map(([k, v]) => (
                <li key={k} className="flex justify-between py-2 text-sm">
                  <span className="text-navy">{k}</span>
                  <span className="tabular-nums text-muted">{v}</span>
                </li>
              ))}
              {(rows as [string, number][]).length === 0 && <li className="py-2 text-sm text-muted">Aucune donnée</li>}
            </ul>
          </section>
        ))}
      </div>

      <section aria-label="Liste des demandes" className="card overflow-hidden">
        <form className="flex flex-wrap gap-3 border-b border-line p-4" action="/admin">
          <input name="q" defaultValue={sp.q} placeholder="Nom, téléphone, formation…" className="input max-w-xs" aria-label="Rechercher" />
          <select name="status" defaultValue={status ?? ""} className="input max-w-[220px]" aria-label="Statut">
            <option value="">Tous les statuts</option>
            {leadStatuses.map((s) => (
              <option key={s} value={s}>
                {statusLabels[s]}
              </option>
            ))}
          </select>
          <button className="h-12 rounded-full bg-navy px-5 text-sm font-medium text-white">Filtrer</button>
          {(status || q) && (
            <Link href="/admin" className="self-center text-sm text-muted underline">
              Réinitialiser
            </Link>
          )}
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-surface-2 text-xs uppercase tracking-[0.08em] text-muted">
              <tr>
                {["Date", "Nom", "Type", "Formation", "Source", "Conseiller", "Relance", "Statut"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-lavender-soft/50">
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{new Date(l.createdAt).toLocaleDateString("fr-FR")}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${l.id}`} className="font-medium text-navy underline-offset-2 hover:underline">
                      {l.fullName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{intentLabels[l.intent]}</td>
                  <td className="px-4 py-3">{programName(l.programSlug)}</td>
                  <td className="px-4 py-3 text-muted">{l.source.utm_source || (l.source.referrer ? "référent" : "direct")}</td>
                  <td className="px-4 py-3">{l.assignedAdvisor ?? "—"}</td>
                  <td className={cn("whitespace-nowrap px-4 py-3", l.followUpAt && l.followUpAt < now ? "text-red" : "text-muted")}>
                    {l.followUpAt ? new Date(l.followUpAt).toLocaleDateString("fr-FR") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-lavender px-2.5 py-1 text-xs font-medium text-navy">{statusLabels[l.status]}</span>
                  </td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-muted">
                    Aucune demande.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
