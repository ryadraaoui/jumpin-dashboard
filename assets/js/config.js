/* Supabase connection + shared client.
   The CDN bundle exposes the global `supabase`; we create `window.db` from it
   so page scripts never have to think about the namespace collision. */
window.APP_CONFIG = {
  SUPABASE_URL: 'https://yzyjiucvwrrmjfgwizio.supabase.co',
  SUPABASE_ANON_KEY:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl6eWppdWN2d3JybWpmZ3dpemlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5OTg4NjMsImV4cCI6MjA5MzU3NDg2M30.20nx27Qyn1R_vQ9SHaGXOzy5qLRRbDz4M9MFzaK6nt8',

  /* Address lookup. Defaults to the keyless OpenStreetMap provider so the
     Morocco-only autocomplete works with no setup. To use a paid provider do
     NOT put the token here — copy config.local.example.js to config.local.js
     (git-ignored) and load it after this file. */
  /* 'auto' picks the most accurate provider that is configured:
     Google Places -> Mapbox -> Nominatim (keyless last resort, misses house
     numbers and most business names — not a production choice). */
  GEOCODER_PROVIDER: 'auto', // 'auto' | 'google' | 'mapbox' | 'nominatim'
  GOOGLE_PLACES_KEY: '',
  MAPBOX_TOKEN: '',
};

/* Local overrides win, so a deploy can inject a key without editing this
   file: window.APP_CONFIG_LOCAL = { GEOCODER_KEY: '...' }. */
Object.assign(window.APP_CONFIG, window.APP_CONFIG_LOCAL || {});

window.db = window.supabase.createClient(
  window.APP_CONFIG.SUPABASE_URL,
  window.APP_CONFIG.SUPABASE_ANON_KEY,
  { auth: { persistSession: true, autoRefreshToken: true } }
);
