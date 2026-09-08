/* Copy to config.local.js (git-ignored) and load it right after config.js in
   any page that geocodes. Keys are injected here at deploy time — never
   committed, never hardcoded in config.js.

   In CI/hosting, generate this file from environment variables, e.g.
     echo "window.APP_CONFIG_LOCAL={GEOCODER_PROVIDER:'mapbox',GEOCODER_KEY:'$GEOCODER_KEY'};" > config.local.js
*/
window.APP_CONFIG_LOCAL = {
  GEOCODER_PROVIDER: 'mapbox', // 'nominatim' (keyless, default) | 'mapbox' | 'google'
  GEOCODER_KEY: '',            // MAPBOX_TOKEN or GOOGLE_MAPS_API_KEY
};
