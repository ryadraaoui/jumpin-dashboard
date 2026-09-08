/* Paramètres du studio: edit the studio profile created during onboarding.
   Reads the full studios row (Auth only carries what the shell needs) and
   saves back to the same row, scoped by the owner's studio id. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('settings', { studio, user });

  const DISCIPLINES = ['Yoga', 'Pilates', 'Boxe', 'Cycling', 'Dance', 'Wellness', 'HIIT'];
  const GENDER_RESTRICTIONS = ['Mixte', 'Femmes uniquement', 'Hommes uniquement'];
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  const view = Util.$('#view');
  let current = null; // the studio row as last saved
  let address = null; // the shared autocomplete widget, bound on each render
  let savedAddress = ''; // the address text as stored, to detect an edit
  let studioExtras = []; // location columns that exist on studios
  let coverFile = null; // a newly chosen file, not yet uploaded
  let coverPreviewUrl = null;

  view.innerHTML = `
    ${Shell.pageHeader({
      title: 'Paramètres du studio',
      subtitle: 'Les informations que les membres voient sur votre studio.',
    })}
    <div id="panel" class="mt-5">${Util.skeleton(4)}</div>`;

  try {
    studioExtras = await Data.detectStudioColumns();
    current = await Data.getStudio(studio.id);
  } catch (error) {
    console.log('studios read error:', error);
    Util.setHtml('#panel', Util.errorState(error.message || 'Could not load your studio.'));
    return;
  }

  renderForm();

  /* ---------- form ---------- */

  function renderForm() {
    const chosen = new Set((current.disciplines || []).map((d) => String(d).toLowerCase()));

    Util.setHtml(
      '#panel',
      `<form id="settings-form" class="space-y-5 card px-5 py-6 sm:px-6" novalidate>
        <div>
          <label class="label" for="f-name">Studio name</label>
          <input class="field" id="f-name" name="name" required maxlength="120"
                 autocomplete="organization" value="${Util.escapeHtml(current.name || '')}" />
        </div>

        <div>
          <label class="label" for="f-description">Description</label>
          <textarea class="field" id="f-description" name="description" rows="3" maxlength="600"
                    placeholder="What makes your studio worth the trip?">${Util.escapeHtml(
                      current.description || ''
                    )}</textarea>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="f-neighborhood">Neighborhood</label>
            <input class="field" id="f-neighborhood" name="neighborhood" required maxlength="120"
                   value="${Util.escapeHtml(current.neighborhood || '')}" />
          </div>
          <div>
            <label class="label" for="f-phone">Phone number</label>
            <input class="field" id="f-phone" name="phone" type="tel" maxlength="40"
                   autocomplete="tel" value="${Util.escapeHtml(current.phone || '')}" />
          </div>
        </div>

        <div>
          <label class="label" for="f-address">Address</label>
          ${AddressInput.markup({
            value: current.address || '',
            hint: 'Modifiez l’adresse en choisissant une suggestion marocaine — la position sur la carte suit.',
          })}
        </div>

        <div>
          <p class="label">Disciplines offered</p>
          <div class="flex flex-wrap gap-2">
            ${DISCIPLINES.map(
              (d) => `<label class="cursor-pointer">
                <input type="checkbox" class="peer sr-only" name="disciplines" value="${Util.escapeHtml(
                  d
                )}" ${chosen.has(d.toLowerCase()) ? 'checked' : ''} />
                <span class="inline-flex items-center rounded-full border border-ink/15 bg-white px-4 py-2 text-sm text-ink/70 transition hover:border-ink/30 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:font-medium peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/30">${Util.escapeHtml(
                  d
                )}</span>
              </label>`
            ).join('')}
          </div>
        </div>

        <div>
          <p class="label">Gender restriction</p>
          <div class="flex flex-wrap gap-2">
            ${GENDER_RESTRICTIONS.map(
              (option) => `<label class="cursor-pointer">
                <input type="radio" class="peer sr-only" name="gender_restriction" value="${Util.escapeHtml(
                  option
                )}" ${
                (current.gender_restriction || 'Mixte') === option ? 'checked' : ''
              } />
                <span class="inline-flex items-center rounded-full border border-ink/15 bg-white px-4 py-2 text-sm text-ink/70 transition hover:border-ink/30 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:font-medium peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/30">${Util.escapeHtml(
                  option
                )}</span>
              </label>`
            ).join('')}
          </div>
        </div>

        <div>
          <p class="label">Cover image</p>
          <input id="f-cover" name="cover" type="file" accept="image/*" class="sr-only" />
          <div id="cover-current" class="${current.cover_image_url ? '' : 'hidden'} overflow-hidden rounded-2xl border border-ink/[0.07] bg-sand">
            <img id="cover-img" alt="Cover" class="h-44 w-full object-cover"
                 src="${Util.escapeHtml(current.cover_image_url || '')}" />
            <div class="flex items-center justify-between gap-3 px-4 py-3">
              <p id="cover-meta" class="min-w-0 truncate text-xs text-muted">Image actuelle</p>
              <label for="f-cover" class="shrink-0 cursor-pointer text-xs font-medium text-burgundy hover:underline">Remplacer</label>
            </div>
          </div>
          <label for="f-cover" id="cover-empty"
                 class="${current.cover_image_url ? 'hidden' : 'flex'} cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/15 bg-white px-6 py-9 text-center transition hover:border-burgundy/40">
            <svg class="h-7 w-7 text-muted/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M4 17l4.5-4.5 3.5 3.5 3-2.5L20 18" />
            </svg>
            <span class="mt-3 text-sm font-medium text-ink">Ajouter une image</span>
            <span class="mt-1 text-xs text-muted/75">JPG ou PNG, jusqu'à 5 Mo</span>
          </label>
          <p class="mt-1.5 text-xs text-muted/75">Envoyée dans le bucket <span class="font-mono text-[11px]">studio-images</span>.</p>
        </div>

        <p id="form-error" class="hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>
        <p id="form-success" class="hidden rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800"></p>

        <div class="flex items-center justify-end gap-2 border-t border-ink/10 pt-5">
          <button type="button" id="reset" class="btn-ghost">Annuler</button>
          <button type="submit" id="save" class="btn-primary">Enregistrer</button>
        </div>
      </form>`
    );

    wire();
  }

  /* ---------- wiring ---------- */

  function wire() {
    const form = Util.$('#settings-form');

    // Same widget as the onboarding — assets/js/address-autocomplete.js.
    savedAddress = (current.address || '').trim();
    address = AddressInput.attach({
      input: Util.$('#f-address'),
      list: Util.$('#f-address-suggestions'),
      status: Util.$('#f-address-status'),
      hint: Util.$('#f-address-hint'),
      neighborhoodInput: Util.$('#f-neighborhood'),
      onPick: () => clearMessages(),
    });
    const errEl = Util.$('#form-error');
    const okEl = Util.$('#form-success');
    const saveBtn = Util.$('#save');
    const fileInput = Util.$('#f-cover');

    function clearMessages() {
      errEl.classList.add('hidden');
      okEl.classList.add('hidden');
    }

    function showError(message) {
      okEl.classList.add('hidden');
      errEl.textContent = message;
      errEl.classList.remove('hidden');
      errEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function describeError(error) {
      if (!error) return 'Unknown error';
      return [error.message || String(error), error.details || '', error.hint || '', error.code ? `code ${error.code}` : '']
        .filter(Boolean)
        .join(' · ');
    }

    /* ---- cover image ---- */

    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        showError('Ce fichier n’est pas une image. Choisissez un JPG ou un PNG.');
        fileInput.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showError('Cette image dépasse 5 Mo. Choisissez-en une plus légère.');
        fileInput.value = '';
        return;
      }
      clearMessages();
      coverFile = file;
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      coverPreviewUrl = URL.createObjectURL(file);
      Util.$('#cover-img').src = coverPreviewUrl;
      Util.$('#cover-meta').textContent = `${file.name} · ${
        file.size >= 1024 * 1024
          ? `${(file.size / 1024 / 1024).toFixed(1)} Mo`
          : `${Math.max(1, Math.round(file.size / 1024))} Ko`
      } — enregistrez pour l’appliquer`;
      Util.$('#cover-current').classList.remove('hidden');
      Util.$('#cover-empty').classList.add('hidden');
    });

    /* ---- discard ---- */

    Util.$('#reset').addEventListener('click', () => {
      savedAddress = (current.address || '').trim();
      coverFile = null;
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      coverPreviewUrl = null;
      renderForm();
    });

    /* ---- save ---- */

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearMessages();

      const name = form.name.value.trim();
      const neighborhood = form.neighborhood.value.trim();
      const addressText = form.address.value.trim();
      if (!name) return showError('Donnez un nom à votre studio.');
      if (!neighborhood) return showError('Ajoutez le quartier que les membres recherchent.');
      if (!addressText) return showError('Ajoutez l’adresse.');

      /* A changed address must come with fresh coordinates, or the map pin
         would keep pointing at the old place. An untouched address keeps
         whatever is already stored. */
      const place = address.picked();
      const addressChanged = addressText !== savedAddress;
      if (addressChanged && (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lng))) {
        return showError(
          'Choisissez une adresse marocaine dans la liste de suggestions pour mettre à jour la position sur la carte.'
        );
      }

      const disciplines = Util.$$('input[name="disciplines"]:checked', form).map((box) => box.value);
      if (!disciplines.length) return showError('Choisissez au moins une discipline.');

      saveBtn.disabled = true;

      const payload = {
        name,
        description: form.description.value.trim() || null,
        neighborhood,
        address: addressText,
        phone: form.phone.value.trim() || null,
        disciplines,
        gender_restriction:
          Util.$('input[name="gender_restriction"]:checked', form)?.value || null,
      };

      /* Coordinates come from the chosen suggestion. lat/lng are the columns
         the iOS map reads; the rest are sent only if the table has them. */
      if (place) {
        payload.address = place.formatted;
        if (studioExtras.includes('lat')) payload.lat = place.lat;
        if (studioExtras.includes('lng')) payload.lng = place.lng;
        if (studioExtras.includes('city')) payload.city = place.city;
        if (studioExtras.includes('country')) payload.country = place.country;
        if (studioExtras.includes('formatted_address')) payload.formatted_address = place.formatted;
      }

      if (coverFile) {
        saveBtn.textContent = 'Envoi de l’image…';
        try {
          payload.cover_image_url = await Data.uploadStudioCover(user.id, coverFile);
        } catch (error) {
          console.log('Supabase upload error:', error);
          saveBtn.disabled = false;
          saveBtn.textContent = 'Enregistrer';
          showError(`L’envoi de l’image a échoué — ${describeError(error)}`);
          return;
        }
      }

      saveBtn.textContent = 'Enregistrement…';
      try {
        current = await Data.updateStudio(studio.id, user.id, payload);
      } catch (error) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Enregistrer';
        showError(describeError(error));
        return;
      }

      // Keep the header in step with the new name / neighbourhood.
      Object.assign(studio, {
        name: current.name,
        neighborhood: current.neighborhood,
        address: current.address,
      });
      Shell.mount('settings', { studio, user });

      coverFile = null;
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      coverPreviewUrl = null;

      renderForm();
      const saved = Util.$('#form-success');
      saved.textContent = 'Modifications enregistrées.';
      saved.classList.remove('hidden');
      Util.toast('Paramètres enregistrés');
    });
  }
})();
