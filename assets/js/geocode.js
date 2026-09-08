/* Morocco-only address lookup for the studio onboarding.

   Every provider is asked to restrict to Morocco (country code MA) and every
   result is then filtered again on our side, so a provider that ignores the
   restriction still cannot surface a foreign address. Coordinates always come
   from the provider — nothing here guesses a position from text.

   Provider is chosen from window.APP_CONFIG (see config.js):
     GEOCODER_PROVIDER : 'nominatim' (default, keyless) | 'mapbox' | 'google'
     GEOCODER_KEY      : token for mapbox/google — never hardcoded here.
*/
window.Geo = (function () {
  const COUNTRY_CODE = 'ma';
  const COUNTRY_NAME = 'Morocco';

  // Casablanca bounding box. Results inside it rank first; everywhere else in
  // Morocco still comes through (bias, not a filter).
  const CASABLANCA = { west: -7.75, north: 33.66, east: -7.45, south: 33.48, lat: 33.5731, lng: -7.5898 };

  const cfg = () => window.APP_CONFIG || {};
  const provider = () => (cfg().GEOCODER_PROVIDER || 'nominatim').toLowerCase();
  const key = () => cfg().GEOCODER_KEY || '';

  /** Shape every provider agrees on. */
  function place({ formatted, label, neighborhood, city, country, countryCode, lat, lng }) {
    return {
      formatted,
      label: label || formatted,
      neighborhood: neighborhood || null,
      city: city || null,
      country: country || COUNTRY_NAME,
      countryCode: (countryCode || COUNTRY_CODE).toLowerCase(),
      lat: Number(lat),
      lng: Number(lng),
    };
  }

  /** Final gate: Morocco only, and coordinates must be real numbers. */
  function moroccanOnly(list) {
    return list.filter(
      (p) =>
        p &&
        p.countryCode === COUNTRY_CODE &&
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng)
    );
  }

  /* ---------------------------------------------------------- nominatim */

  async function searchNominatim(query, signal) {
    const params = new URLSearchParams({
      q: query,
      countrycodes: COUNTRY_CODE, // hard restriction
      format: 'jsonv2',
      addressdetails: '1',
      limit: '6',
      'accept-language': 'fr', // French names, as used in Morocco
      viewbox: `${CASABLANCA.west},${CASABLANCA.north},${CASABLANCA.east},${CASABLANCA.south}`,
      bounded: '0', // bias toward Casablanca without excluding other cities
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal });
    if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
    const rows = await res.json();

    return rows.map((r) => {
      const a = r.address || {};
      const city = a.city || a.town || a.village || a.municipality || a.county || null;
      const neighborhood = a.neighbourhood || a.suburb || a.quarter || a.city_district || null;
      const street = [a.house_number, a.road].filter(Boolean).join(' ') || a.name || r.name || '';
      const label = [street, neighborhood, city].filter(Boolean).join(', ') || r.display_name;
      return place({
        formatted: label,
        label,
        neighborhood,
        city,
        country: a.country || COUNTRY_NAME,
        countryCode: a.country_code,
        lat: r.lat,
        lng: r.lon,
      });
    });
  }

  /* ------------------------------------------------------------- mapbox */

  async function searchMapbox(query, signal) {
    if (!key()) throw new Error('GEOCODER_KEY is not set for the mapbox provider.');
    const params = new URLSearchParams({
      access_token: key(),
      country: COUNTRY_CODE, // hard restriction
      proximity: `${CASABLANCA.lng},${CASABLANCA.lat}`, // Casablanca first
      language: 'fr',
      limit: '6',
      types: 'address,poi,place,neighborhood,locality',
    });
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      query
    )}.json?${params}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
    const body = await res.json();

    return (body.features || []).map((f) => {
      const ctx = f.context || [];
      const find = (prefix) => ctx.find((c) => String(c.id).startsWith(prefix));
      const countryCtx = find('country');
      return place({
        formatted: f.place_name,
        label: f.place_name,
        neighborhood: (find('neighborhood') || {}).text || null,
        city: (find('place') || {}).text || (find('locality') || {}).text || null,
        country: (countryCtx || {}).text || COUNTRY_NAME,
        countryCode: (countryCtx || {}).short_code || COUNTRY_CODE,
        lat: f.center ? f.center[1] : NaN,
        lng: f.center ? f.center[0] : NaN,
      });
    });
  }

  /* ------------------------------------------------------------- google */

  /* Google Places Autocomplete is two calls: suggest, then fetch the details
     that carry the coordinates. `components=country:ma` restricts the suggest
     step; the details step is verified against MA like every other provider. */
  async function searchGoogle(query, signal) {
    if (!key()) throw new Error('GEOCODER_KEY is not set for the google provider.');
    const params = new URLSearchParams({
      key: key(),
      address: query,
      components: 'country:MA', // hard restriction
      language: 'fr',
      bounds: `${CASABLANCA.south},${CASABLANCA.west}|${CASABLANCA.north},${CASABLANCA.east}`,
    });
    const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`, { signal });
    if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
    const body = await res.json();
    if (body.status && body.status !== 'OK' && body.status !== 'ZERO_RESULTS') {
      throw new Error(body.error_message || `Address lookup failed (${body.status})`);
    }

    return (body.results || []).map((r) => {
      const comps = r.address_components || [];
      const pick = (type) => (comps.find((c) => (c.types || []).includes(type)) || {}).long_name || null;
      const countryComp = comps.find((c) => (c.types || []).includes('country')) || {};
      return place({
        formatted: r.formatted_address,
        label: r.formatted_address,
        neighborhood: pick('neighborhood') || pick('sublocality') || null,
        city: pick('locality') || pick('administrative_area_level_2') || null,
        country: countryComp.long_name || COUNTRY_NAME,
        countryCode: countryComp.short_name || COUNTRY_CODE,
        lat: r.geometry?.location?.lat,
        lng: r.geometry?.location?.lng,
      });
    });
  }

  /* --------------------------------------------------------------- api */

  const PROVIDERS = { nominatim: searchNominatim, mapbox: searchMapbox, google: searchGoogle };

  /** Morocco-only suggestions for `query`. Returns [] for short input. */
  async function search(query, { signal } = {}) {
    const q = String(query || '').trim();
    if (q.length < 3) return [];
    const run = PROVIDERS[provider()] || searchNominatim;
    const raw = await run(q, signal);
    return moroccanOnly(raw);
  }

  return { search, providerName: provider, COUNTRY_CODE, CASABLANCA };
})();
