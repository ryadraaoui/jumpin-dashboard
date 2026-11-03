# Studio Admin Dashboard

> This repository also contains **`sherbrooke-site/`**, a separate Next.js project for the
> Académie de Sherbrooke — Campus Casablanca website. It has its own `package.json` and README,
> and does not affect the dashboard below.

A studio owner signs in, and every screen is scoped to the one studio where
`studios.owner_id = auth.uid()`.

HTML + Tailwind (CDN) + vanilla JS + Supabase JS (CDN). No build step, no npm.

## Run it

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8777
# http://127.0.0.1:8777
```

Add your dashboard origin to **Supabase → Authentication → URL Configuration →
Redirect URLs** if you later enable email links. Password sign-in needs no extra setup.

## Files

| File | Purpose |
|---|---|
| `index.html` | Login (email + password) |
| `onboarding.html` | First-run studio setup for an owner with no studio |
| `dashboard.html` | Bookings this week, upcoming classes, available spots |
| `calendar.html` | Month / week schedule grid — add, edit and delete sessions |
| `classes.html` | List / create / edit / archive classes |
| `sessions.html` | Schedule, edit, cancel and restore sessions |
| `bookings.html` | Who booked, which class, when, status, credits |
| `earnings.html` | Credits per month + per-class breakdown |
| `assets/js/config.js` | Supabase URL + anon key, creates `window.db` |
| `assets/js/auth.js` | Session guard, resolves the owner's studio |
| `assets/js/data.js` | All studio-scoped queries |
| `assets/js/shell.js` | Shared header + nav |
| `assets/js/util.js` | Dates, formatting, modals, toasts |

## First-run onboarding

An account with no row in `studios` is not an error — it is a studio that hasn't
been set up yet. Both entry points send it to `onboarding.html`:

- **Login** — after a successful sign-in, `index.html` looks for a studio and
  routes to onboarding instead of the dashboard when there is none.
- **Any protected page** — `Auth.requireStudio()` redirects to onboarding
  rather than rendering a notice.

The flow collects name, description, neighborhood, address and phone (step 1),
then disciplines and a cover image (step 2). Name, neighborhood, address and at
least one discipline are required; description, phone and the cover are optional.
On finish it uploads the image to the `studio-images` bucket, inserts the row
with `owner_id` set to the signed-in user, and replaces the page with the
dashboard. `onboarding.html` bounces to the dashboard if the account already
owns a studio, so it can't be used to create a second one by hand.

If the upload fails, the error line offers **Continue without it** — the studio
is still created, with `cover_image_url` left null.

### Storage bucket

The cover image is written to `studio-images` at `<user id>/cover-<timestamp>.<ext>`
and stored as the public URL, so the bucket must exist and be public:

```sql
insert into storage.buckets (id, name, public)
values ('studio-images', 'studio-images', true)
on conflict (id) do nothing;

-- an owner writes only inside their own folder
create policy "owner uploads studio images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "studio images are readable" on storage.objects
  for select using (bucket_id = 'studio-images');
```

## Calendar

`calendar.html` is the main scheduling screen. Month view by default, week view
behind the toggle; both are plain CSS grid, no calendar library.

- **Month** — seven columns, one cell per day, sessions as colour-coded chips
  showing time, class name and spots left. Days with more sessions than fit show
  "+N more", which opens the full day.
- **Week** — an hour grid with each session positioned by start time and sized by
  its class duration. Overlapping sessions split the column side by side. The
  grid scrolls horizontally on a phone; the page itself never does.
- **Colour** comes from `classes.discipline`; unknown or missing disciplines fall
  back to a neutral taupe. The legend lists only the disciplines you actually use.
- **Clicking** an empty day (month) or a time slot (week) opens the add form
  pre-filled with that date and time. Clicking a session opens the same form with
  a Delete button. Every change updates local state and repaints — no reload.

### What the form can and cannot store

`class_sessions` is `id, class_id, starts_at, is_cancelled` and nothing else, so
the form's other fields have no column of their own:

- **Duration, spots and credits** are read from the class and are editable. Saving
  a changed value writes it to `classes`, which affects **every** session of that
  class — the form says so, and names the before/after values before you save.
- **Instructor name** and **class image** have nowhere to go at all. Those two
  inputs render disabled with an explanation. The page feature-detects both
  columns on load, so adding either one turns the field on with no code change:

```sql
alter table class_sessions add column instructor_name text;
alter table class_sessions add column image_url text;
```

The image upload targets the `class-images` bucket, mirroring `studio-images`:

```sql
insert into storage.buckets (id, name, public)
values ('class-images', 'class-images', true)
on conflict (id) do nothing;

create policy "owner uploads class images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'class-images' and (storage.foldername(name))[1] in (
    select id::text from studios where owner_id = auth.uid()));

create policy "class images are readable" on storage.objects
  for select using (bucket_id = 'class-images');
```

Deleting a session is a real `delete`. The existing `owner manages own sessions`
policy already covers it; a session with bookings may be refused by a foreign key,
and the error is shown as-is so you can cancel it instead.

### Reading a write failure

The save path uploads the image **before** inserting the session, so a storage
refusal aborts the save and can look like an insert failure. The error code tells
you which layer said no:

| code | layer | means |
|---|---|---|
| `42501` | PostgREST | table RLS refused — the message names the table |
| `AccessDenied` (403) | Storage | `storage.objects` policy refused, or the bucket is missing |
| `PGRST301` | PostgREST | the JWT itself was rejected (expired / wrong project) |

`AccessDenied` never comes from a table write. Session writes log
`current user: <uuid>` before firing and refuse to send without a session, so an
RLS refusal with a real uuid in the console is a policy problem, not a lost token.

## Studio location (address autocomplete)

The address field in **onboarding** and in **Paramètres du studio** is a
Morocco-only autocomplete. Both use the same widget
(`assets/js/address-autocomplete.js`) over the same provider layer
(`assets/js/geocode.js`) — there is no second implementation. The coordinates
saved are the ones the provider returned for the chosen suggestion; nothing is
inferred from the typed text.

In settings, an address left untouched saves as before. Editing the text drops
the confirmed coordinates, and saving is refused until a suggestion is picked —
so a changed address can never keep the old map pin.

**Provider.** `assets/js/geocode.js` picks the most accurate provider that is
configured — `GEOCODER_PROVIDER: 'auto'` resolves in this order:

| Order | Provider | Key | Country restriction | Casablanca bias | Business names |
|---|---|---|---|---|---|
| 1 | Google Places | `GOOGLE_PLACES_KEY` | `componentRestrictions: {country:'ma'}` | `bounds` | yes |
| 2 | Mapbox | `MAPBOX_TOKEN` | `country=ma` | `proximity` | yes (`poi`) |
| 3 | Nominatim | none | `countrycodes=ma` | `viewbox`+`bounded=0` | patchy |

Nominatim is a **last resort only**, so the field still works with no key: it
misses house numbers (`12 Rue Ahmed El Figuigui Casablanca` → nothing) and most
business names. Configure Google or Mapbox for production.

Google Places has no CORS on its REST endpoints, so that provider loads the Maps
JavaScript API with the Places library and uses `AutocompleteService` +
`PlacesService.getDetails` (one session token per lookup). Mapbox and Nominatim
are plain `fetch`.

Whatever the provider returns is filtered again here: a result is only offered
if its country code is `ma` **and** it has finite coordinates.

**Manual pin.** If autocomplete cannot find the exact spot, "Ajuster sur la
carte" opens a small Leaflet map (OpenStreetMap tiles, keyless, independent of
the geocoder). Dragging or clicking places a pin, the point is reverse-geocoded
for its address, and "Utiliser ce point" makes those coordinates the saved ones.
A pin outside Morocco is refused.

**Keys are never committed.** `config.js` ships both key slots empty. Copy
`config.local.example.js` to `config.local.js` (git-ignored) and load it after
`config.js`; generate it from the environment at deploy time:

```bash
echo "window.APP_CONFIG_LOCAL={GOOGLE_PLACES_KEY:'$GOOGLE_PLACES_KEY'};" > config.local.js
```

Restrict the key by HTTP referrer (Google) or URL (Mapbox) — a browser key is
visible to anyone who views source, so the referrer restriction is what protects it.

### Columns

`studios.lat` and `studios.lng` already exist and are `double precision` —
**these are the columns the iOS app reads** (`DBStudio.lat/lng` →
`Studio.latitude/longitude` → the map pin). Do not add `latitude`/`longitude`:
the app would ignore them.

The remaining address fields are optional. The onboarding detects which exist
and sends only those, so setup keeps working before the migration is run:

```sql
alter table studios
  add column if not exists city              text,
  add column if not exists country           text,
  add column if not exists formatted_address text;

-- lat/lng already exist as double precision. If yours does not have them:
-- alter table studios
--   add column if not exists lat double precision,
--   add column if not exists lng double precision;
```

Nothing backfills existing rows: a studio with an address but no coordinates
keeps loading, and the iOS app leaves it off the map rather than pinning it
at (0, 0).

## How scoping works

`class_sessions` and `bookings` have no `studio_id` column, so they are reached
through the class:

```
bookings -> class_sessions -> classes.studio_id
```

`data.js` does this with PostgREST inner embeds, e.g.

```js
db.from('bookings')
  .select('..., class_sessions!inner(..., classes!inner(id, name, studio_id))')
  .eq('class_sessions.classes.studio_id', studioId)
```

## Schema this app expects

```
studios        id, owner_id, name, description, address, neighborhood, phone,
               disciplines (text[]), cover_image_url, rating, is_active, created_at
classes        id, studio_id, name, discipline, description, duration_minutes,
               max_capacity, credits_required, is_active
class_sessions id, class_id, starts_at, is_cancelled
               (optional, auto-detected: instructor_name, image_url)
bookings       id, user_id, class_session_id, status, credits_used,
               booked_at, cancelled_at
users          id, full_name, avatar_url, credit_balance, created_at
```

Notes on how that shape drives the UI:

- **Session capacity is per-class, not per-session.** `class_sessions` has no
  spots column, so the session form shows capacity read-only (inherited from
  `classes.max_capacity`) and links to the class to change it. Adding
  `class_sessions.spots` later is the clean fix if you want per-session overrides.
- **Cancelling a session** sets `is_cancelled = true`. It does not touch or
  refund the bookings attached to it — the confirmation dialog says so.
- **A booking counts** toward spots and earnings unless `status = 'cancelled'`
  or `cancelled_at` is set. The status filter on the Bookings page is built from
  the values actually present in your data, so it fits whatever vocabulary you use.
- **Earnings** sum `bookings.credits_used` by `booked_at` month.

## Row Level Security

The app uses the anon key, so owners only see their own data if RLS says so.
Verify these policies exist — without them the pages load but come back empty:

```sql
-- studios: an owner reads their own studio
create policy "owner reads own studio" on studios
  for select using (owner_id = auth.uid());

-- studios: onboarding needs this, or "Create studio" fails with a
-- row-level security error
create policy "owner creates own studio" on studios
  for insert to authenticated with check (owner_id = auth.uid());

-- classes: read + write your own studio's classes
create policy "owner reads own classes" on classes
  for select using (exists (
    select 1 from studios s where s.id = classes.studio_id and s.owner_id = auth.uid()));

create policy "owner writes own classes" on classes
  for all using (exists (
    select 1 from studios s where s.id = classes.studio_id and s.owner_id = auth.uid()))
  with check (exists (
    select 1 from studios s where s.id = classes.studio_id and s.owner_id = auth.uid()));

-- class_sessions: reached through the class
create policy "owner manages own sessions" on class_sessions
  for all using (exists (
    select 1 from classes c join studios s on s.id = c.studio_id
    where c.id = class_sessions.class_id and s.owner_id = auth.uid()))
  with check (exists (
    select 1 from classes c join studios s on s.id = c.studio_id
    where c.id = class_sessions.class_id and s.owner_id = auth.uid()));

-- bookings: read-only for the owner
create policy "owner reads own bookings" on bookings
  for select using (exists (
    select 1 from class_sessions cs
    join classes c on c.id = cs.class_id
    join studios s on s.id = c.studio_id
    where cs.id = bookings.class_session_id and s.owner_id = auth.uid()));

-- users: only the members who booked at this studio
create policy "owner reads booking members" on users
  for select using (exists (
    select 1 from bookings b
    join class_sessions cs on cs.id = b.class_session_id
    join classes c on c.id = cs.class_id
    join studios s on s.id = c.studio_id
    where b.user_id = users.id and s.owner_id = auth.uid()));
```

The `users` policy matters for the Bookings page: without it, member names come
back `null` and rows show "Member".

## Security note

The anon key is public by design and safe to ship in client code — RLS is what
actually protects the data. The `.eq('studio_id', …)` filters in `data.js` are
convenience and defence in depth, not a substitute for the policies above.
