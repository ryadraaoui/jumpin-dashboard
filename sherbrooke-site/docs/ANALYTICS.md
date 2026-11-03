# Analytics convention

Events are pushed to the Google Tag Manager `dataLayer` by `track()` in
`src/lib/analytics/client.ts`. The typed catalogue lives in
`src/lib/analytics/events.ts`, so an unknown event name or a wrong property
fails the TypeScript build.

## Rules

1. **Naming**: `snake_case`, `object_action` (`program_view`, `inquiry_form_submit`).
2. **No personal data**: never send a name, phone number, email or free-text message. Search
   queries are normalised and truncated to 60 characters.
3. **Success = confirmed by the backend**: `inquiry_form_submit` and `application_submit` fire
   only after `/api/leads` answers `ok: true`. `appointment_booking_success` fires only on the
   booking provider's own confirmation message.
4. **Attribution**: first-touch UTM parameters (`utm_*`, `gclid`, `fbclid`), the landing page
   and the external referrer are kept in `sessionStorage` for the visit only. No cookie is set.
   They are attached to the lead record server-side, never sent to analytics with PII.

## Events

| Event | When | Properties |
|---|---|---|
| `program_search` | Finder / catalogue / site search settles (debounced 0.7–0.8 s) | `query?`, `cycle?`, `domain?`, `format?`, `results`, `surface` |
| `program_view` | Program page mounted | `program_slug`, `cycle` |
| `program_compare` | Comparison table opened | `program_slugs`, `count` |
| `inquiry_form_start` | First focus in an inquiry / appointment-request form | `form`, `surface` |
| `inquiry_form_submit` | Server stored the lead | `form`, `program_slug?`, `duplicate` |
| `appointment_booking_start` | Booking widget loaded, or request form started | `provider` |
| `appointment_booking_success` | Cal.com / Calendly confirmed a booking | `provider` |
| `application_start` | First interaction with the application flow, or external-portal click | `program_slug?`, `mode` |
| `application_submit` | Server stored the pre-application | `program_slug?` |
| `whatsapp_click` | WhatsApp link clicked (shown only when a number is configured) | `surface` |
| `cta_click` | Primary CTAs (navbar, admissions block, sticky bar) | `cta`, `surface` |

## Setup

Set `NEXT_PUBLIC_GTM_ID=GTM-XXXX`. In GTM, create one Custom Event trigger per event name
and forward it to GA4 (or another tool). Mark `inquiry_form_submit`,
`appointment_booking_success` and `application_submit` as conversions.

**Cost per enrolled student**: ad spend per `utm_source`/`utm_campaign` ÷ leads that reach
status `enrolled` in the back-office (see the `lead_funnel_monthly` view in `db/schema.sql`).
