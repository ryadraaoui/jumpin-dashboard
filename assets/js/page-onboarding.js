/* Studio setup onboarding.
   Reached when a signed-in owner has no studio yet. Collects the studio
   profile over two steps, uploads the cover image to the `studio-images`
   bucket, creates the studios row with owner_id = the signed-in user, then
   hands off to the dashboard. */
(async function () {
  const user = await Auth.requireUser();

  const view = Util.$('#view');
  const DISCIPLINES = ['Yoga', 'Pilates', 'Boxe', 'Cycling', 'Dance', 'Wellness', 'HIIT'];
  const GENDER_RESTRICTIONS = ['Mixte', 'Femmes uniquement', 'Hommes uniquement'];
  // Mirrors the member app's own onboarding (users.objectif / vibe / planning).
  const OBJECTIFS = ['Perte de poids', 'Renforcement', 'Bien-être', 'Flexibilité', 'Cardio'];
  const VIBES = ['Calme', 'Modéré', 'Intense'];
  const PLANNING_SLOTS = ['Matin', 'Midi', 'Après-midi', 'Soir'];
  const TOTAL_STEPS = 5;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  const CHIP_CLASS =
    'inline-flex items-center rounded-full border border-ink/15 bg-white px-4 py-2 text-sm text-ink/70 transition hover:border-ink/30 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:font-medium peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/30';

  /** One choice chip backed by a real radio/checkbox, so keyboard use works. */
  function chip(type, name, value) {
    return `<label class="cursor-pointer">
      <input type="${type}" class="peer sr-only" name="${name}" value="${Util.escapeHtml(value)}" />
      <span class="${CHIP_CLASS}">${Util.escapeHtml(value)}</span>
    </label>`;
  }

  /* An account that already owns a studio has nothing to set up. */
  try {
    const existing = await Auth.fetchStudio(user.id);
    if (existing) {
      location.replace('dashboard.html');
      return;
    }
  } catch (err) {
    view.innerHTML = Util.errorState(err.message || 'Could not reach Supabase.');
    return;
  }

  let step = 1;
  let studioExtras = []; // which of objectif / vibe / planning the table has
  let coverFile = null;
  let coverPreviewUrl = null;
  let skipImage = false; // set when the owner chooses to finish without a cover

  view.innerHTML = `
    <div class="text-center">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-burgundy">
        <svg class="h-7 w-7 text-cream" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 20V9.5L12 4l8 5.5V20" /><path d="M9.5 20v-5.5h5V20" />
        </svg>
      </div>
      <h1 class="mt-5 font-display text-3xl font-semibold tracking-tight">Set up your studio</h1>
      <p class="mt-2 text-sm text-muted">A few details and you're ready to take bookings.</p>
    </div>

    <div class="mx-auto mt-7 flex max-w-xs items-center gap-3">
      <div class="flex flex-1 gap-1.5">
        ${Array.from({ length: TOTAL_STEPS }, (_, i) =>
          `<span data-bar="${i + 1}" class="h-1.5 flex-1 rounded-full ${
            i === 0 ? 'bg-burgundy' : 'bg-ink/10'
          } transition"></span>`
        ).join('')}
      </div>
      <p id="step-label" class="shrink-0 text-xs font-medium text-muted/75">Step 1 of ${TOTAL_STEPS}</p>
    </div>

    <form id="setup-form" class="mt-5 card px-6 py-7 shadow-sm" novalidate>
      <section data-step="1" class="space-y-4">
        <div>
          <label class="label" for="f-name">Studio name</label>
          <input class="field" id="f-name" name="name" required maxlength="120"
                 autocomplete="organization" placeholder="Maison Vinyasa" />
        </div>
        <div>
          <label class="label" for="f-description">Description</label>
          <textarea class="field" id="f-description" name="description" rows="3" maxlength="600"
                    placeholder="What makes your studio worth the trip?"></textarea>
          <p class="mt-1.5 text-xs text-muted/75">Optional — members see this on your studio page.</p>
        </div>
        <div>
          <label class="label" for="f-neighborhood">Neighborhood</label>
          <input class="field" id="f-neighborhood" name="neighborhood" required maxlength="120"
                 placeholder="Le Marais" />
        </div>
        <div>
          <label class="label" for="f-address">Address</label>
          ${AddressInput.markup()}
        </div>
        <div>
          <label class="label" for="f-phone">Phone number</label>
          <input class="field" id="f-phone" name="phone" type="tel" maxlength="40"
                 autocomplete="tel" placeholder="+33 1 42 00 00 00" />
          <p class="mt-1.5 text-xs text-muted/75">Optional — how members reach you about a booking.</p>
        </div>
      </section>

      <section data-step="2" class="hidden space-y-6">
        <div>
          <p class="label">Disciplines offered</p>
          <p class="-mt-1 mb-3 text-xs text-muted/75">Pick every discipline you teach. At least one.</p>
          <div class="flex flex-wrap gap-2">
            ${DISCIPLINES.map(
              (d) => `<label class="cursor-pointer">
                <input type="checkbox" class="peer sr-only" name="disciplines" value="${Util.escapeHtml(d)}" />
                <span class="inline-flex items-center rounded-full border border-ink/15 bg-white px-4 py-2 text-sm text-ink/70 transition hover:border-ink/30 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:font-medium peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/30">${Util.escapeHtml(
                  d
                )}</span>
              </label>`
            ).join('')}
          </div>
        </div>

        <div>
          <p class="label">Gender restriction</p>
          <p class="-mt-1 mb-3 text-xs text-muted/75">Who can book at your studio.</p>
          <div class="flex flex-wrap gap-2">
            ${GENDER_RESTRICTIONS.map(
              (option) => `<label class="cursor-pointer">
                <input type="radio" class="peer sr-only" name="gender_restriction" value="${Util.escapeHtml(
                  option
                )}" ${option === 'Mixte' ? 'checked' : ''} />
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
          <div id="cover-drop">
            <label for="f-cover" id="cover-zone"
                   class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/15 bg-white px-6 py-9 text-center transition hover:border-burgundy/40">
              <svg class="h-7 w-7 text-muted/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M4 17l4.5-4.5 3.5 3.5 3-2.5L20 18" />
              </svg>
              <span class="mt-3 text-sm font-medium text-ink">Add a cover image</span>
              <span class="mt-1 text-xs text-muted/75">Drag one in, or tap to choose · JPG or PNG, up to 5 MB</span>
            </label>
          </div>
          <div id="cover-chosen" class="hidden overflow-hidden rounded-2xl border border-ink/[0.07] bg-sand">
            <img id="cover-img" alt="Cover preview" class="h-44 w-full object-cover" />
            <div class="flex items-center justify-between gap-3 px-4 py-3">
              <p id="cover-meta" class="min-w-0 truncate text-xs text-muted"></p>
              <button type="button" id="cover-remove" class="shrink-0 text-xs font-medium text-muted underline underline-offset-2 transition hover:text-ink">Remove</button>
            </div>
          </div>
          <p class="mt-1.5 text-xs text-muted/75">Optional — you can add one later.</p>
        </div>
      </section>

      <section data-step="3" class="hidden">
        <p class="label">Objectif du studio</p>
        <p class="-mt-1 mb-3 text-xs text-muted/75">Ce que vos cours aident les membres à atteindre.</p>
        <div class="flex flex-wrap gap-2">
          ${OBJECTIFS.map((o) => chip('radio', 'objectif', o)).join('')}
        </div>
      </section>

      <section data-step="4" class="hidden">
        <p class="label">Ambiance</p>
        <p class="-mt-1 mb-3 text-xs text-muted/75">L'énergie que vos séances dégagent.</p>
        <div class="flex flex-wrap gap-2">
          ${VIBES.map((v) => chip('radio', 'vibe', v)).join('')}
        </div>
      </section>

      <section data-step="5" class="hidden">
        <p class="label">Créneaux visés</p>
        <p class="-mt-1 mb-3 text-xs text-muted/75">Quand vos membres viennent le plus. Plusieurs choix possibles.</p>
        <div class="flex flex-wrap gap-2">
          ${PLANNING_SLOTS.map((p) => chip('checkbox', 'planning', p)).join('')}
        </div>
      </section>

      <p id="form-error" class="mt-5 hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>

      <div class="mt-6 flex items-center justify-between gap-3">
        <button type="button" id="back" class="btn-ghost invisible">Back</button>
        <button type="submit" id="primary" class="btn-primary">Continue</button>
      </div>
    </form>

    <p class="mt-6 text-center text-xs text-muted/70">
      Signed in as ${Util.escapeHtml(user.email || 'your account')} ·
      <button id="signout" class="font-medium underline underline-offset-2 transition hover:text-ink/70">Sign out</button>
    </p>`;

  const form = Util.$('#setup-form');
  const errEl = Util.$('#form-error');
  const primary = Util.$('#primary');
  const backBtn = Util.$('#back');
  const fileInput = Util.$('#f-cover');

  Util.$('#signout').addEventListener('click', Auth.signOut);

  /* ---------- address autocomplete (Morocco only) ---------- */

  // Same widget as the studio settings — see assets/js/address-autocomplete.js.
  const addressField = AddressInput.attach({
    input: Util.$('#f-address'),
    list: Util.$('#f-address-suggestions'),
    status: Util.$('#f-address-status'),
    hint: Util.$('#f-address-hint'),
    neighborhoodInput: Util.$('#f-neighborhood'),
    onPick: () => clearError(),
  });


  /* ---------- steps ---------- */

  function goTo(next) {
    step = next;
    clearError();
    Util.$$('[data-step]').forEach((s) => s.classList.toggle('hidden', Number(s.dataset.step) !== step));
    Util.$$('[data-bar]').forEach((bar) => {
      bar.className = `h-1.5 flex-1 rounded-full transition ${
        Number(bar.dataset.bar) <= step ? 'bg-burgundy' : 'bg-ink/10'
      }`;
    });
    Util.$('#step-label').textContent = `Step ${step} of ${TOTAL_STEPS}`;
    backBtn.classList.toggle('invisible', step === 1);
    primary.textContent = step === TOTAL_STEPS ? 'Create studio' : 'Continue';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const firstField = Util.$(`[data-step="${step}"] input, [data-step="${step}"] textarea`);
    if (firstField && step === 1) firstField.focus();
  }

  backBtn.addEventListener('click', () => goTo(Math.max(1, step - 1)));

  /* ---------- error line ---------- */

  function clearError() {
    errEl.classList.add('hidden');
    errEl.textContent = '';
  }

  function showError(message, action) {
    errEl.innerHTML =
      `<span>${Util.escapeHtml(message)}</span>` +
      (action
        ? ` <button type="button" id="err-action" class="font-medium underline underline-offset-2">${Util.escapeHtml(
            action.label
          )}</button>`
        : '');
    errEl.classList.remove('hidden');
    if (action) Util.$('#err-action', errEl).addEventListener('click', action.onClick);
  }

  /* ---------- cover image ---------- */

  function setCover(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showError('That file is not an image. Choose a JPG or PNG.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showError('That image is larger than 5 MB. Choose a smaller one.');
      return;
    }
    clearError();
    skipImage = false;
    coverFile = file;
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    coverPreviewUrl = URL.createObjectURL(file);
    Util.$('#cover-img').src = coverPreviewUrl;
    const size =
      file.size >= 1024 * 1024
        ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    Util.$('#cover-meta').textContent = `${file.name} · ${size}`;
    Util.$('#cover-drop').classList.add('hidden');
    Util.$('#cover-chosen').classList.remove('hidden');
  }

  function clearCover() {
    coverFile = null;
    skipImage = false;
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    coverPreviewUrl = null;
    fileInput.value = '';
    Util.$('#cover-chosen').classList.add('hidden');
    Util.$('#cover-drop').classList.remove('hidden');
  }

  fileInput.addEventListener('change', () => setCover(fileInput.files[0]));
  Util.$('#cover-remove').addEventListener('click', clearCover);

  const zone = Util.$('#cover-zone');
  ['dragenter', 'dragover'].forEach((evt) =>
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      zone.classList.add('border-burgundy', 'bg-burgundy/[0.04]');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      zone.classList.remove('border-burgundy', 'bg-burgundy/[0.04]');
    })
  );
  zone.addEventListener('drop', (e) => setCover(e.dataTransfer?.files?.[0]));

  /* ---------- submit ---------- */

  /** Everything Supabase told us, flattened into one line for the UI.
      The full object goes to the console — this is the readable version. */
  function describeError(error) {
    if (!error) return 'Unknown error';
    const parts = [
      error.message || String(error),
      error.details || '',
      error.hint || '',
      error.code ? `code ${error.code}` : '',
      error.status || error.statusCode ? `status ${error.status || error.statusCode}` : '',
    ].filter(Boolean);
    return parts.join(' · ');
  }

  function setBusy(label) {
    primary.disabled = !!label;
    backBtn.disabled = !!label;
    primary.textContent = label || (step === 1 ? 'Continue' : 'Create studio');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const name = form.name.value.trim();
    const neighborhood = form.neighborhood.value.trim();
    const address = form.address.value.trim();

    if (step === 1) {
      if (!name) return showError('Give your studio a name.');
      if (!neighborhood) return showError('Add the neighborhood members will search for.');
      if (!address) return showError('Add the street address.');
      const place = addressField.picked();
      if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) {
        return showError(
          'Choisissez une adresse marocaine dans la liste de suggestions pour enregistrer la position sur la carte.'
        );
      }
      goTo(2);
      return;
    }

    const disciplines = Util.$$('input[name="disciplines"]:checked', form).map((i) => i.value);
    const objectif = Util.$('input[name="objectif"]:checked', form)?.value || null;
    const vibe = Util.$('input[name="vibe"]:checked', form)?.value || null;
    const planning = Util.$$('input[name="planning"]:checked', form).map((i) => i.value);

    if (step === 2) {
      if (!disciplines.length) return showError('Choose at least one discipline.');
      goTo(3);
      return;
    }
    if (step === 3) {
      if (!objectif) return showError('Choisissez un objectif.');
      goTo(4);
      return;
    }
    if (step === 4) {
      if (!vibe) return showError('Choisissez une ambiance.');
      goTo(5);
      return;
    }
    if (!planning.length) return showError('Choisissez au moins un créneau.');

    let coverUrl = null;
    if (coverFile && !skipImage) {
      setBusy('Uploading image…');
      try {
        coverUrl = await Data.uploadStudioCover(user.id, coverFile);
      } catch (error) {
        console.log('Supabase upload error:', error);
        setBusy(null);
        showError(`Cover image upload failed — ${describeError(error)}`, {
          label: 'Continue without it',
          onClick: () => {
            skipImage = true;
            form.requestSubmit();
          },
        });
        return;
      }
    }

    setBusy('Creating studio…');
    const payload = {
      name,
      description: form.description.value.trim() || null,
      neighborhood,
      address,
      phone: form.phone.value.trim() || null,
      disciplines,
      gender_restriction:
        Util.$('input[name="gender_restriction"]:checked', form)?.value || null,
      cover_image_url: coverUrl,
      is_active: true,
    };

    // Only send the profile columns the table actually has — a stock studios
    // table would reject the whole insert and block setup entirely.
    if (studioExtras.includes('objectif')) payload.objectif = objectif;
    if (studioExtras.includes('vibe')) payload.vibe = vibe;
    if (studioExtras.includes('planning')) payload.planning = planning;

    /* Location. Coordinates come from the chosen suggestion, never from
       parsing the text. lat/lng are the columns the iOS map reads. */
    const place = addressField.picked();
    if (place) {
      if (studioExtras.includes('lat')) payload.lat = place.lat;
      if (studioExtras.includes('lng')) payload.lng = place.lng;
      if (studioExtras.includes('city')) payload.city = place.city;
      if (studioExtras.includes('country')) payload.country = place.country;
      if (studioExtras.includes('formatted_address')) payload.formatted_address = place.formatted;
      if (place.neighborhood && !payload.neighborhood) payload.neighborhood = place.neighborhood;
    }

    try {
      await Data.createStudio(user.id, payload);
    } catch (error) {
      console.log('Supabase insert error:', error);
      console.log('Attempted studios payload:', { ...payload, owner_id: user.id });
      setBusy(null);
      showError(describeError(error));
      return;
    }

    Util.toast('Studio created');
    location.replace('dashboard.html');
  });

  goTo(1);

  Data.detectStudioColumns()
    .then((cols) => {
      studioExtras = cols;
      const missing = ['objectif', 'vibe', 'planning'].filter((c) => !cols.includes(c));
      if (missing.length) {
        console.log(
          `studios is missing ${missing.join(', ')} — those answers will not be saved. ` +
            `Add them with: alter table studios add column objectif text, add column vibe text, add column planning text[];`
        );
      }
    })
    .catch((error) => console.log('studio column detection failed:', error));
})();
