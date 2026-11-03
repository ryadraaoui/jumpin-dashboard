-- Lead store for LEADS_STORE=supabase (Postgres / Supabase).
-- The full lead document lives in `data` (jsonb); indexed columns support
-- de-duplication, idempotency and the admin views.
--
-- Access model: the website server uses the SERVICE ROLE key (server-side only,
-- never exposed to the browser). RLS is enabled with NO public policies, so the
-- anon key cannot read or write applicant data.

create table if not exists public.leads (
  id               uuid primary key,
  created_at       timestamptz not null default now(),
  status           text not null check (status in (
                     'new','contacted','qualified','appointment_booked','applied',
                     'admitted','enrolled','lost','withdrawn','unqualified')),
  idempotency_key  uuid not null unique,
  dedupe_key       text not null,
  data             jsonb not null
);

create index if not exists leads_dedupe_idx  on public.leads (dedupe_key, created_at desc);
create index if not exists leads_status_idx  on public.leads (status);
create index if not exists leads_created_idx on public.leads (created_at desc);

alter table public.leads enable row level security;
-- (intentionally no policies: only the service role bypasses RLS)

-- Reporting helper: funnel by month and source (for cost-per-enrolment once
-- ad spend is joined from the marketing side).
create or replace view public.lead_funnel_monthly as
select date_trunc('month', created_at) as month,
       coalesce(data->'source'->>'utm_source', 'direct') as source,
       count(*)                                           as leads,
       count(*) filter (where status in ('appointment_booked','applied','admitted','enrolled')) as engaged,
       count(*) filter (where status = 'enrolled')        as enrolled
from public.leads
group by 1, 2;
