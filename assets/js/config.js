/* Supabase connection + shared client.
   The CDN bundle exposes the global `supabase`; we create `window.db` from it
   so page scripts never have to think about the namespace collision. */
window.APP_CONFIG = {
  SUPABASE_URL: 'https://yzyjiucvwrrmjfgwizio.supabase.co',
  SUPABASE_ANON_KEY:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl6eWppdWN2d3JybWpmZ3dpemlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5OTg4NjMsImV4cCI6MjA5MzU3NDg2M30.20nx27Qyn1R_vQ9SHaGXOzy5qLRRbDz4M9MFzaK6nt8',
};

window.db = window.supabase.createClient(
  window.APP_CONFIG.SUPABASE_URL,
  window.APP_CONFIG.SUPABASE_ANON_KEY,
  { auth: { persistSession: true, autoRefreshToken: true } }
);
