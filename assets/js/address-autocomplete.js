/* Morocco-only address autocomplete, shared by the onboarding and the studio
   settings. The suggestions and coordinates come from Geo (assets/js/geocode.js)
   — this file only owns the dropdown, the keyboard handling and the
   "confirmed vs edited" state that gates saving.

   Usage:
     const address = AddressInput.attach({
       input, list, status, hint,          // elements
       neighborhoodInput,                  // optional, filled when left empty
       onPick(place), onInvalidate(),      // optional callbacks
     });
     address.picked()   -> the chosen place, or null once the text is edited
     address.confirm(p) -> mark an already-stored address as confirmed

   A place is { formatted, label, neighborhood, city, country, countryCode,
   lat, lng } and is only ever produced by the provider, never parsed here. */
window.AddressInput = (function () {
  const HINT_DEFAULT = 'Sélectionnez une adresse marocaine dans la liste ou ajustez le point sur la carte.';
  const HINT_NONE =
    'Aucune adresse trouvée. Essayez le nom du studio ou de la rue — ou ajustez le point sur la carte.';
  const LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  const LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';

  /* Leaflet powers the manual pin. It is keyless and independent of the
     geocoding provider, so the fallback works whatever is configured. */
  let leafletReady = null;
  function loadLeaflet() {
    if (leafletReady) return leafletReady;
    leafletReady = new Promise((resolve, reject) => {
      if (window.L) return resolve(window.L);
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = LEAFLET_CSS;
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = LEAFLET_JS;
      js.async = true;
      js.onload = () => resolve(window.L);
      js.onerror = () => reject(new Error('La carte n’a pas pu être chargée.'));
      document.head.appendChild(js);
    });
    return leafletReady;
  }
  const HINT_MUTED = 'mt-1.5 text-xs text-muted/75';
  const HINT_OK = 'mt-1.5 text-xs text-emerald-700';
  const HINT_ERROR = 'mt-1.5 text-xs text-rose-700';

  function attach({ input, list, status, hint, neighborhoodInput, onPick, onInvalidate }) {
    const id = input.id;
    const toggleBtn = document.getElementById(`${id}-map-toggle`);
    const mapWrap = document.getElementById(`${id}-map-wrap`);
    const mapEl = document.getElementById(`${id}-map`);
    const pinLabel = document.getElementById(`${id}-pin-label`);
    const confirmBtn = document.getElementById(`${id}-pin-confirm`);
    let picked = null;
    let suggestions = [];
    let activeIndex = -1;
    let searchTimer = null;
    let inFlight = null;
    let lastQuery = '';

    function close() {
      list.classList.add('hidden');
      list.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      suggestions = [];
      activeIndex = -1;
    }

    function paint() {
      if (!suggestions.length) return close();
      list.innerHTML = suggestions
        .map(
          (p, i) => `<li role="option" aria-selected="${i === activeIndex}" data-index="${i}"
            class="cursor-pointer px-4 py-2.5 text-sm ${i === activeIndex ? 'bg-sand' : ''}">
            <span class="block truncate font-medium text-ink">${Util.escapeHtml(p.label)}</span>
            <span class="block truncate text-xs text-muted">${Util.escapeHtml(
              [p.city, p.country].filter(Boolean).join(' · ')
            )}</span>
          </li>`
        )
        .join('');
      list.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
    }

    function setHint(text, className) {
      if (!hint) return;
      hint.textContent = text;
      hint.className = className;
    }

    function confirmedHint(place, source) {
      const where = [place.city, place.country].filter(Boolean).join(', ');
      setHint(
        `✓ ${where} — position enregistrée (${place.lat.toFixed(5)}, ${place.lng.toFixed(5)})` +
          (source ? ` · ${source}` : ''),
        HINT_OK
      );
    }

    /** Typing after a pick drops the coordinates: they no longer match the text. */
    function invalidate() {
      const had = !!picked;
      picked = null;
      setHint(HINT_DEFAULT, HINT_MUTED);
      if (had && onInvalidate) onInvalidate();
    }

    function choose(index) {
      const place = suggestions[index];
      if (!place) return;
      picked = place;
      input.value = place.formatted;
      // Only fill an empty neighbourhood, so anything typed by hand survives.
      if (place.neighborhood && neighborhoodInput && !neighborhoodInput.value.trim()) {
        neighborhoodInput.value = place.neighborhood;
      }
      close();
      if (status) status.textContent = '';
      confirmedHint(place);
      if (onPick) onPick(place);
    }

    async function run(query) {
      if (inFlight) inFlight.abort();
      inFlight = new AbortController();
      if (status) status.textContent = '…';
      try {
        const results = await Geo.search(query, { signal: inFlight.signal });
        if (query !== lastQuery) return; // a newer keystroke won
        suggestions = results;
        activeIndex = -1;
        if (status) status.textContent = '';
        if (!results.length) {
          close();
          setHint(HINT_NONE, HINT_MUTED);
          return;
        }
        paint();
      } catch (error) {
        if (error.name === 'AbortError') return;
        if (status) status.textContent = '';
        console.log('address lookup error:', error);
        setHint(`Recherche d'adresse indisponible — ${error.message}`, HINT_ERROR);
      }
    }

    input.addEventListener('input', () => {
      invalidate();
      const query = input.value.trim();
      lastQuery = query;
      clearTimeout(searchTimer);
      if (query.length < 3) {
        if (status) status.textContent = '';
        close();
        return;
      }
      // Debounced: one request per pause, well inside the provider's rate limit.
      searchTimer = setTimeout(() => run(query), 350);
    });

    input.addEventListener('keydown', (e) => {
      if (list.classList.contains('hidden')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        activeIndex = (activeIndex + delta + suggestions.length) % suggestions.length;
        paint();
      } else if (e.key === 'Enter' && activeIndex >= 0) {
        e.preventDefault(); // pick the highlighted address instead of submitting
        choose(activeIndex);
      } else if (e.key === 'Escape') {
        close();
      }
    });

    list.addEventListener('mousedown', (e) => {
      const item = e.target.closest('[data-index]');
      if (!item) return;
      e.preventDefault(); // keep focus so blur does not close the list first
      choose(Number(item.dataset.index));
    });

    input.addEventListener('blur', () => setTimeout(close, 120));

    /* ---------- manual pin fallback ---------- */

    let map = null;
    let marker = null;
    let pending = null; // the pin's place, until the studio confirms it

    function setPending(p) {
      pending = p;
      if (!confirmBtn) return;
      confirmBtn.disabled = !p;
      pinLabel.textContent = p
        ? `${p.formatted} (${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})`
        : 'Déplacez le point sur l’emplacement exact du studio.';
    }

    async function movePin(lat, lng) {
      setPending(null);
      pinLabel.textContent = 'Recherche de l’adresse…';
      try {
        setPending(await Geo.reverse(lat, lng));
      } catch (error) {
        pinLabel.textContent = error.message;
      }
    }

    async function openMap() {
      mapWrap.classList.remove('hidden');
      toggleBtn.textContent = 'Masquer la carte';
      let L;
      try {
        L = await loadLeaflet();
      } catch (error) {
        pinLabel.textContent = error.message;
        return;
      }
      const start = picked || pending;
      const centre = start
        ? [start.lat, start.lng]
        : [Geo.CASABLANCA.lat, Geo.CASABLANCA.lng];

      if (!map) {
        map = L.map(mapEl, { attributionControl: true }).setView(centre, start ? 17 : 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '© OpenStreetMap',
        }).addTo(map);
        marker = L.marker(centre, { draggable: true }).addTo(map);
        marker.on('dragend', () => {
          const { lat, lng } = marker.getLatLng();
          movePin(lat, lng);
        });
        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          movePin(e.latlng.lat, e.latlng.lng);
        });
      } else {
        map.setView(centre, start ? 17 : 12);
        marker.setLatLng(centre);
      }
      setTimeout(() => map.invalidateSize(), 60); // it was hidden until now
      if (start) setPending(start);
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (mapWrap.classList.contains('hidden')) openMap();
        else {
          mapWrap.classList.add('hidden');
          toggleBtn.textContent = 'Ajuster sur la carte';
        }
      });
      confirmBtn.addEventListener('click', () => {
        if (!pending) return;
        picked = pending;
        input.value = pending.formatted;
        if (pending.neighborhood && neighborhoodInput && !neighborhoodInput.value.trim()) {
          neighborhoodInput.value = pending.neighborhood;
        }
        close();
        confirmedHint(picked, 'point placé manuellement');
        if (onPick) onPick(picked);
      });
    }

    return {
      picked: () => picked,
      /** Treat an already-stored address as confirmed (settings, on load). */
      confirm(place) {
        picked = place || null;
        if (picked) confirmedHint(picked);
      },
      reset() {
        picked = null;
        close();
        setHint(HINT_DEFAULT, HINT_MUTED);
      },
    };
  }

  /** Markup for the field, so both pages render an identical control. */
  function markup({ id = 'f-address', name = 'address', value = '', placeholder = 'Boulevard Anfa, Casablanca', hint = HINT_DEFAULT } = {}) {
    return `<div class="relative">
        <input class="field" id="${id}" name="${name}" required maxlength="240"
               autocomplete="off" role="combobox" aria-expanded="false"
               aria-autocomplete="list" aria-controls="${id}-suggestions"
               placeholder="${Util.escapeHtml(placeholder)}" value="${Util.escapeHtml(value)}" />
        <div id="${id}-status" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted"></div>
        <ul id="${id}-suggestions" role="listbox"
            class="absolute z-20 mt-1 hidden max-h-64 w-full overflow-y-auto rounded-2xl border border-ink/10 bg-white py-1 shadow-xl shadow-ink/10"></ul>
      </div>
      <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <p id="${id}-hint" class="${HINT_MUTED}">${Util.escapeHtml(hint)}</p>
        <button type="button" id="${id}-map-toggle"
                class="shrink-0 text-xs font-medium text-burgundy hover:underline">Ajuster sur la carte</button>
      </div>
      <div id="${id}-map-wrap" class="mt-2 hidden overflow-hidden rounded-2xl border border-ink/10 bg-white">
        <div id="${id}-map" class="h-56 w-full"></div>
        <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <p id="${id}-pin-label" class="min-w-0 flex-1 truncate text-xs text-muted">Déplacez le point sur l’emplacement exact du studio.</p>
          <button type="button" id="${id}-pin-confirm" disabled
                  class="shrink-0 rounded-full bg-burgundy px-4 py-1.5 text-xs font-medium text-white transition hover:bg-burgundy/90 disabled:opacity-40">Utiliser ce point</button>
        </div>
      </div>`;
  }

  return { attach, markup, HINT_DEFAULT, HINT_MUTED };
})();
