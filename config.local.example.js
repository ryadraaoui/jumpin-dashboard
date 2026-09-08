/* Copy to config.local.js (git-ignored) and load it right after config.js on
   any page that geocodes (onboarding.html, settings.html). Keys are injected
   here at deploy time — never committed, never hardcoded in config.js.

   Generate it from environment variables in CI/hosting, e.g.

     echo "window.APP_CONFIG_LOCAL={GOOGLE_PLACES_KEY:'$GOOGLE_PLACES_KEY'};" > config.local.js

   Provider notes for Morocco:

   Google Places (most accurate for Moroccan streets and businesses)
     - Google Cloud console -> enable "Maps JavaScript API" AND "Places API".
     - Create an API key, then restrict it: Application restrictions ->
       HTTP referrers -> your dashboard origin. Without a referrer restriction
       a browser key is usable by anyone who views source.
     - The country restriction (components country:MA) is applied in code.

   Mapbox (good alternative, plain fetch, no extra script)
     - Create a PUBLIC token (pk....) at account.mapbox.com.
     - Restrict it by URL in the token settings.
     - country=ma and a Casablanca proximity bias are applied in code.
*/
window.APP_CONFIG_LOCAL = {
  // Leave GEOCODER_PROVIDER as 'auto' to use whichever key is present.
  GEOCODER_PROVIDER: 'auto', // 'auto' | 'google' | 'mapbox' | 'nominatim'

  GOOGLE_PLACES_KEY: '',     // preferred
  MAPBOX_TOKEN: '',          // used when no Google key is set
};
