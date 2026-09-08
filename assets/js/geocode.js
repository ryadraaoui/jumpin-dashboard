/* Morocco-only place + address lookup.

   Provider order is accuracy first: Google Places, then Mapbox, then
   OpenStreetMap/Nominatim as a last resort. Nominatim is kept only so the
   field still works with no key configured — it misses house numbers and most
   business names, so it is not a production choice.

   Every provider is asked to restrict to Morocco (MA) and every result is
   filtered again here, so a provider that ignored the restriction still could
   not surface a foreign address. Coordinates always come from the provider —
   from a chosen suggestion, or from reverse geocoding a pin the studio placed.

   Config (window.APP_CONFIG, see config.js — never hardcode keys):
     GEOCODER_PROVIDER : 'auto' (default) | 'google' | 'mapbox' | 'nominatim'
     GOOGLE_PLACES_KEY : Maps JavaScript API key with the Places library
     MAPBOX_TOKEN      : Mapbox public token
*/
window.Geo = (function () {
  const COUNTRY_CODE = 'ma';
  const COUNTRY_NAME = 'Maroc';

  // Casablanca. Results here rank first; the rest of Morocco still comes through.
  const CASABLANCA = {
    lat: 33.5731, lng: -7.5898,
    west: -7.75, north: 33.66, east: -7.45, south: 33.48,
  };
  // Morocco bounding box, used to sanity-check a manually placed pin.
  const MOROCCO_BOUNDS = { west: -17.2, south: 20.7, east: -0.9, north: 36.0 };

  const cfg = () => window.APP_CONFIG || {};
  const googleKey = () => cfg().GOOGLE_PLACES_KEY || '';
  const mapboxToken = () => cfg().MAPBOX_TOKEN || '';

  /** Accuracy first; Nominatim only when nothing is configured. */
  function provider() {
    const forced = (cfg().GEOCODER_PROVIDER || 'auto').toLowerCase();
    if (forced !== 'auto') return forced;
    if (googleKey()) return 'google';
    if (mapboxToken()) return 'mapbox';
    return 'nominatim';
  }

  function place({ name, formatted, label, neighborhood, city, country, countryCode, lat, lng }) {
    const line = formatted || label || name || '';
    return {
      name: name || null,
      formatted: line,
      label: label || (name && name !== line ? `${name} — ${line}` : line),
      neighborhood: neighborhood || null,
      city: city || null,
      country: country || COUNTRY_NAME,
      countryCode: (countryCode || COUNTRY_CODE).toLowerCase(),
      lat: Number(lat),
      lng: Number(lng),
    };
  }

  const inMorocco = (lat, lng) =>
    Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= MOROCCO_BOUNDS.south && lat <= MOROCCO_BOUNDS.north &&
    lng >= MOROCCO_BOUNDS.west && lng <= MOROCCO_BOUNDS.east;

  /** Final gate: Morocco only, real coordinates. */
  const moroccanOnly = (list) =>
    list.filter((p) => p && p.countryCode === COUNTRY_CODE && Number.isFinite(p.lat) && Number.isFinite(p.lng));

  /* ------------------------------------------------------------- google */

  /* Places REST is not CORS-enabled, so the browser path is the Maps JS API
     with the Places library. Loaded once, on first use. */
  let googleReady = null;
  function loadGoogle() {
    if (googleReady) return googleReady;
    googleReady = new Promise((resolve, reject) => {
      if (window.google?.maps?.places) return resolve(window.google);
      if (!googleKey()) return reject(new Error('GOOGLE_PLACES_KEY is not set.'));
      const cb = '__geoGoogleReady';
      window[cb] = () => resolve(window.google);
      const s = document.createElement('script');
      s.src =
        `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleKey())}` +
        `&libraries=places&language=fr&region=MA&callback=${cb}`;
      s.async = true;
      s.onerror = () => reject(new Error('Google Maps could not be loaded — check the key and its referrer restrictions.'));
      document.head.appendChild(s);
    });
    return googleReady;
  }

  let googleSession = null;
  async function searchGoogle(query) {
    const g = await loadGoogle();
    const svc = new g.maps.places.AutocompleteService();
    googleSession = googleSession || new g.maps.places.AutocompleteSessionToken();
    const bias = new g.maps.LatLngBounds(
      new g.maps.LatLng(CASABLANCA.south, CASABLANCA.west),
      new g.maps.LatLng(CASABLANCA.north, CASABLANCA.east)
    );

    const predictions = await new Promise((resolve, reject) => {
      svc.getPlacePredictions(
        {
          input: query,
          componentRestrictions: { country: COUNTRY_CODE }, // Morocco only
          bounds: bias, // Casablanca first, others still allowed
          sessionToken: googleSession,
          // no `types` filter: addresses AND businesses both come back
        },
        (res, status) => {
          const S = g.maps.places.PlacesServiceStatus;
          if (status === S.OK && res) resolve(res);
          else if (status === S.ZERO_RESULTS) resolve([]);
          else reject(new Error(`Google Places: ${status}`));
        }
      );
    });

    // Details give the coordinates and the address parts.
    const svcDetails = new g.maps.places.PlacesService(document.createElement('div'));
    const details = await Promise.all(
      predictions.slice(0, 6).map(
        (p) =>
          new Promise((resolve) => {
            svcDetails.getDetails(
              {
                placeId: p.place_id,
                fields: ['name', 'formatted_address', 'geometry', 'address_component'],
                sessionToken: googleSession,
              },
              (d, status) => {
                if (status !== g.maps.places.PlacesServiceStatus.OK || !d) return resolve(null);
                const comps = d.address_components || [];
                const pick = (t) => (comps.find((c) => (c.types || []).includes(t)) || {}).long_name || null;
                const countryComp = comps.find((c) => (c.types || []).includes('country')) || {};
                resolve(
                  place({
                    name: d.name,
                    formatted: d.formatted_address,
                    label: p.description,
                    neighborhood: pick('neighborhood') || pick('sublocality_level_1') || pick('sublocality'),
                    city: pick('locality') || pick('administrative_area_level_2'),
                    country: countryComp.long_name,
                    countryCode: countryComp.short_name,
                    lat: d.geometry?.location?.lat(),
                    lng: d.geometry?.location?.lng(),
                  })
                );
              }
            );
          })
      )
    );
    googleSession = null; // a session ends when details are fetched
    return details.filter(Boolean);
  }

  async function reverseGoogle(lat, lng) {
    const g = await loadGoogle();
    const geocoder = new g.maps.Geocoder();
    const res = await new Promise((resolve, reject) => {
      geocoder.geocode({ location: { lat, lng }, language: 'fr' }, (r, status) => {
        if (status === 'OK' && r && r.length) resolve(r);
        else if (status === 'ZERO_RESULTS') resolve([]);
        else reject(new Error(`Google Geocoder: ${status}`));
      });
    });
    if (!res.length) return null;
    const r = res[0];
    const comps = r.address_components || [];
    const pick = (t) => (comps.find((c) => (c.types || []).includes(t)) || {}).long_name || null;
    const countryComp = comps.find((c) => (c.types || []).includes('country')) || {};
    return place({
      formatted: r.formatted_address,
      neighborhood: pick('neighborhood') || pick('sublocality'),
      city: pick('locality') || pick('administrative_area_level_2'),
      country: countryComp.long_name,
      countryCode: countryComp.short_name,
      lat, lng,
    });
  }

  /* ------------------------------------------------------------- mapbox */

  const MAPBOX_TYPES = 'address,poi,place,locality,neighborhood,district';

  function fromMapboxFeature(f) {
    const ctx = f.context || [];
    const find = (prefix) => ctx.find((c) => String(c.id).startsWith(prefix)) || {};
    const countryCtx = find('country');
    const isPoi = (f.place_type || []).includes('poi');
    const street = [f.address, f.text].filter(Boolean).join(' ');
    return place({
      name: isPoi ? f.text : null,
      formatted: f.place_name,
      label: f.place_name,
      neighborhood: find('neighborhood').text || find('locality').text || null,
      city: find('place').text || null,
      country: countryCtx.text,
      countryCode: countryCtx.short_code,
      lat: f.center ? f.center[1] : NaN,
      lng: f.center ? f.center[0] : NaN,
    });
  }

  async function searchMapbox(query, signal) {
    if (!mapboxToken()) throw new Error('MAPBOX_TOKEN is not set.');
    const params = new URLSearchParams({
      access_token: mapboxToken(),
      country: COUNTRY_CODE, // Morocco only
      proximity: `${CASABLANCA.lng},${CASABLANCA.lat}`, // Casablanca first
      language: 'fr',
      limit: '6',
      autocomplete: 'true',
      types: MAPBOX_TYPES, // streets AND businesses
    });
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`,
      { signal }
    );
    if (!res.ok) throw new Error(`Mapbox: ${res.status}`);
    const body = await res.json();
    return (body.features || []).map(fromMapboxFeature);
  }

  async function reverseMapbox(lat, lng) {
    if (!mapboxToken()) throw new Error('MAPBOX_TOKEN is not set.');
    const params = new URLSearchParams({
      access_token: mapboxToken(), language: 'fr', limit: '1', types: 'address,poi,place',
    });
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?${params}`
    );
    if (!res.ok) throw new Error(`Mapbox: ${res.status}`);
    const body = await res.json();
    const f = (body.features || [])[0];
    if (!f) return null;
    const p = fromMapboxFeature(f);
    return place({ ...p, lat, lng }); // keep the pin's own position
  }

  /* ---------------------------------------------------------- nominatim */

  function fromNominatim(r) {
    const a = r.address || {};
    const city = a.city || a.town || a.village || a.municipality || a.county || null;
    const neighborhood = a.neighbourhood || a.suburb || a.quarter || a.city_district || null;
    const street = [a.house_number, a.road].filter(Boolean).join(' ');
    const poi = a.amenity || a.shop || a.leisure || a.building || null;
    const formatted = [street || poi, neighborhood, city].filter(Boolean).join(', ') || r.display_name;
    return place({
      name: poi,
      formatted,
      label: formatted,
      neighborhood, city,
      country: a.country,
      countryCode: a.country_code,
      lat: r.lat, lng: r.lon,
    });
  }

  async function searchNominatim(query, signal) {
    const params = new URLSearchParams({
      q: query, countrycodes: COUNTRY_CODE, format: 'jsonv2', addressdetails: '1',
      limit: '6', 'accept-language': 'fr',
      viewbox: `${CASABLANCA.west},${CASABLANCA.north},${CASABLANCA.east},${CASABLANCA.south}`,
      bounded: '0',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal });
    if (!res.ok) throw new Error(`Nominatim: ${res.status}`);
    return (await res.json()).map(fromNominatim);
  }

  async function reverseNominatim(lat, lng) {
    const params = new URLSearchParams({
      lat: String(lat), lon: String(lng), format: 'jsonv2', addressdetails: '1', 'accept-language': 'fr',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
    if (!res.ok) throw new Error(`Nominatim: ${res.status}`);
    const body = await res.json();
    if (!body || body.error) return null;
    const p = fromNominatim(body);
    return place({ ...p, lat, lng }); // keep the pin's own position
  }

  /* ----------------------------------------------------------------- api */

  const SEARCH = { google: searchGoogle, mapbox: searchMapbox, nominatim: searchNominatim };
  const REVERSE = { google: reverseGoogle, mapbox: reverseMapbox, nominatim: reverseNominatim };

  /** Morocco-only suggestions for `query`. Returns [] for short input. */
  async function search(query, { signal } = {}) {
    const q = String(query || '').trim();
    if (q.length < 3) return [];
    const run = SEARCH[provider()] || searchNominatim;
    return moroccanOnly(await run(q, signal));
  }

  /** The address at a manually placed pin. Refuses anything outside Morocco. */
  async function reverse(lat, lng) {
    if (!inMorocco(lat, lng)) {
      throw new Error('Ce point est en dehors du Maroc.');
    }
    const run = REVERSE[provider()] || reverseNominatim;
    const found = await run(lat, lng);
    // A pin is authoritative for position: keep the coordinates even when the
    // provider has no address for that exact spot.
    if (!found) return place({ formatted: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, lat, lng });
    if (found.countryCode !== COUNTRY_CODE) throw new Error('Ce point est en dehors du Maroc.');
    return found;
  }

  return { search, reverse, providerName: provider, inMorocco, COUNTRY_CODE, CASABLANCA, MOROCCO_BOUNDS };
})();
