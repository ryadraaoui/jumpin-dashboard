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
  const HINT_DEFAULT = 'Commencez à taper, puis choisissez une adresse marocaine dans la liste.';
  const HINT_NONE = 'Aucune adresse marocaine trouvée. Essayez le nom de la rue et la ville.';
  const HINT_MUTED = 'mt-1.5 text-xs text-muted/75';
  const HINT_OK = 'mt-1.5 text-xs text-emerald-700';
  const HINT_ERROR = 'mt-1.5 text-xs text-rose-700';

  function attach({ input, list, status, hint, neighborhoodInput, onPick, onInvalidate }) {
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

    function confirmedHint(place) {
      setHint(
        `✓ ${[place.city, place.country].filter(Boolean).join(', ')} — position enregistrée (${place.lat.toFixed(
          5
        )}, ${place.lng.toFixed(5)})`,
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
      <p id="${id}-hint" class="${HINT_MUTED}">${Util.escapeHtml(hint)}</p>`;
  }

  return { attach, markup, HINT_DEFAULT, HINT_MUTED };
})();
