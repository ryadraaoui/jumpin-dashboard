/* Sessions: schedule, edit, cancel.
   Capacity is a property of the class (classes.max_capacity) — class_sessions
   has no per-session spots column — so the form shows it read-only and links
   to the class for changes. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('sessions', { studio, user });

  const view = Util.$('#view');

  // Filter bar — Monday first, mapped to JS getDay() numbers.
  const WEEKDAYS = [
    { label: 'Lun', day: 1 },
    { label: 'Mar', day: 2 },
    { label: 'Mer', day: 3 },
    { label: 'Jeu', day: 4 },
    { label: 'Ven', day: 5 },
    { label: 'Sam', day: 6 },
    { label: 'Dim', day: 0 },
  ];
  // Minutes since midnight: Matin < 12:00, Après-midi 12:00–17:00, Soir > 17:00.
  const TIME_SLOTS = [
    { key: 'matin', label: 'Matin', match: (m) => m < 720 },
    { key: 'apres-midi', label: 'Après-midi', match: (m) => m >= 720 && m <= 1020 },
    { key: 'soir', label: 'Soir', match: (m) => m > 1020 },
  ];

  let sessions = [];
  let classes = [];
  let counts = {};
  let tab = 'upcoming'; // upcoming | past | cancelled
  const activeDays = new Set(); // getDay() numbers
  const activeSlots = new Set(); // TIME_SLOTS keys
  const selected = new Set(); // session ids ticked for bulk actions
  let sessionExtras = []; // optional class_sessions columns that exist

  view.innerHTML = `
    ${Shell.pageHeader({
      title: 'Sessions',
      subtitle: 'Scheduled times members can book.',
      action: `<button id="add-session" class="btn-primary">
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>
          Add session
        </button>`,
    })}
    <div class="mt-5 segment sm:w-max">
      ${['upcoming', 'past', 'cancelled']
        .map(
          (key) =>
            `<button data-tab="${key}" class="segment-item flex-1 capitalize sm:flex-none">${key}</button>`
        )
        .join('')}
    </div>
    <div class="mt-4 card px-5 py-4">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="mr-1 text-xs font-medium uppercase tracking-wide text-muted">Jour</span>
          ${WEEKDAYS.map(
            (d) =>
              `<button type="button" data-day="${d.day}" class="filter-chip">${d.label}</button>`
          ).join('')}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="mr-1 text-xs font-medium uppercase tracking-wide text-muted">Moment</span>
          ${TIME_SLOTS.map(
            (t) =>
              `<button type="button" data-slot="${t.key}" class="filter-chip">${Util.escapeHtml(
                t.label
              )}</button>`
          ).join('')}
        </div>
        <button type="button" id="clear-filters" class="ml-auto hidden text-xs font-medium text-burgundy hover:underline">Réinitialiser</button>
      </div>
    </div>

    <div id="list" class="mt-5 pb-24">${Util.skeleton(5)}</div>

    <div id="bulk-bar" class="pointer-events-none fixed inset-x-0 bottom-5 z-30 hidden justify-center px-4">
      <div class="pointer-events-auto flex flex-wrap items-center gap-3 rounded-full bg-ink px-4 py-3 text-cream shadow-2xl shadow-ink/30">
        <span id="bulk-count" class="pl-2 text-sm font-medium"></span>
        <button type="button" id="bulk-edit" class="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium transition hover:bg-white/20">Edit selected</button>
        <button type="button" id="bulk-cancel" class="rounded-full bg-rose-500/90 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-rose-500">Cancel selected</button>
        <button type="button" id="bulk-clear" class="rounded-full px-3 py-1.5 text-sm text-cream/70 transition hover:text-cream" aria-label="Clear selection">Clear</button>
      </div>
    </div>`;

  Util.$('#add-session').addEventListener('click', () => openForm(null));

  Util.$$('[data-day]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const day = Number(btn.dataset.day);
      activeDays.has(day) ? activeDays.delete(day) : activeDays.add(day);
      paintFilters();
      render();
    })
  );
  Util.$$('[data-slot]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const key = btn.dataset.slot;
      activeSlots.has(key) ? activeSlots.delete(key) : activeSlots.add(key);
      paintFilters();
      render();
    })
  );
  Util.$('#clear-filters').addEventListener('click', () => {
    activeDays.clear();
    activeSlots.clear();
    paintFilters();
    render();
  });

  /* ---------- bulk selection ---------- */

  Util.$('#bulk-clear').addEventListener('click', () => {
    selected.clear();
    render();
  });
  Util.$('#bulk-edit').addEventListener('click', openBulkEdit);
  Util.$('#bulk-cancel').addEventListener('click', bulkCancel);

  const selectedSessions = () => sessions.filter((s) => selected.has(s.id));

  function paintBulkBar() {
    const bar = Util.$('#bulk-bar');
    const count = selected.size;
    bar.classList.toggle('hidden', count === 0);
    bar.classList.toggle('flex', count > 0);
    Util.$('#bulk-count').textContent = `${count} selected`;
  }

  /** Selection only ever covers rows the owner can currently see. */
  function pruneSelection() {
    const shown = new Set(visible().map((s) => s.id));
    for (const id of [...selected]) if (!shown.has(id)) selected.delete(id);
  }

  function paintFilters() {
    Util.$$('[data-day]').forEach((btn) =>
      btn.classList.toggle('is-active', activeDays.has(Number(btn.dataset.day)))
    );
    Util.$$('[data-slot]').forEach((btn) =>
      btn.classList.toggle('is-active', activeSlots.has(btn.dataset.slot))
    );
    Util.$('#clear-filters').classList.toggle('hidden', !activeDays.size && !activeSlots.size);
  }
  Util.$$('[data-tab]').forEach((btn) =>
    btn.addEventListener('click', () => {
      tab = btn.dataset.tab;
      paintTabs();
      render();
    })
  );

  function paintTabs() {
    Util.$$('[data-tab]').forEach((btn) => {
      const on = btn.dataset.tab === tab;
      btn.className = `segment-item flex-1 capitalize sm:flex-none ${on ? 'is-active' : ''}`;
    });
  }

  /** Day and time-of-day filters. Empty set = that filter is off; the two
      combine, so a session must satisfy both to show. */
  function matchesFilters(s) {
    const when = new Date(s.starts_at);
    if (activeDays.size && !activeDays.has(when.getDay())) return false;
    if (activeSlots.size) {
      const minutes = when.getHours() * 60 + when.getMinutes();
      const slot = TIME_SLOTS.find((t) => t.match(minutes));
      if (!slot || !activeSlots.has(slot.key)) return false;
    }
    return true;
  }

  function visible() {
    const now = Date.now();
    const rows = sessions.filter((s) => {
      if (!matchesFilters(s)) return false;
      const t = new Date(s.starts_at).getTime();
      if (tab === 'cancelled') return s.is_cancelled;
      if (tab === 'past') return !s.is_cancelled && t < now;
      return !s.is_cancelled && t >= now;
    });
    return tab === 'past' ? rows.slice().reverse() : rows;
  }

  function row(s) {
    const cap = Util.num(s.classes?.max_capacity);
    const booked = counts[s.id] || 0;
    const free = Math.max(0, cap - booked);
    const full = cap > 0 && free === 0;
    const past = new Date(s.starts_at).getTime() < Date.now();

    return `<article class="mb-3 card px-5 py-4">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <label class="mt-0.5 flex shrink-0 cursor-pointer items-center" title="Select for bulk actions">
          <input type="checkbox" data-select="${s.id}" class="h-4 w-4 accent-[#50212B]" ${
      selected.has(s.id) ? 'checked' : ''
    } />
        </label>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="truncate font-medium text-ink">${Util.escapeHtml(
              s.classes?.name || 'Class'
            )}</h3>
            ${
              s.is_cancelled
                ? '<span class="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">Cancelled</span>'
                : full
                ? '<span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Full</span>'
                : ''
            }
          </div>
          <p class="mt-1 text-sm text-muted">
            ${Util.fmtDate(s.starts_at)} · ${Util.fmtTime(s.starts_at)}
            ${
              s.classes?.duration_minutes
                ? `<span class="text-muted/60"> · ${s.classes.duration_minutes} min</span>`
                : ''
            }
          </p>
          <p class="mt-2 text-sm text-muted">
            <span class="font-medium text-ink">${booked}</span> booked${
      cap ? ` of ${cap}` : ''
    }${cap && !s.is_cancelled ? ` · <span class="text-ink/70">${free} spot${free === 1 ? '' : 's'} left</span>` : ''}
          </p>
        </div>
        <div class="flex shrink-0 gap-2">
          <button data-edit="${s.id}" class="btn-soft">Edit</button>
          ${
            s.is_cancelled
              ? `<button data-restore="${s.id}" class="btn-soft">Restore</button>`
              : past
              ? ''
              : `<button data-cancel="${s.id}" class="rounded-full border border-rose-200 px-4 py-1.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50">Cancel</button>`
          }
        </div>
      </div>
    </article>`;
  }

  function render() {
    const rows = visible();
    pruneSelection();
    paintBulkBar();
    if (!rows.length) {
      const filtered = activeDays.size || activeSlots.size;
      Util.setHtml(
        '#list',
        Util.emptyState(
          filtered ? `No ${tab} sessions match these filters` : `No ${tab} sessions`,
          filtered
            ? 'Try another day or moment, or reset the filters.'
            : tab === 'upcoming'
            ? 'Add a session to open bookings.'
            : ''
        )
      );
      return;
    }
    Util.setHtml('#list', rows.map(row).join(''));

    Util.$$('[data-edit]').forEach((b) =>
      b.addEventListener('click', () => openForm(sessions.find((s) => s.id === b.dataset.edit)))
    );
    Util.$$('[data-cancel]').forEach((b) =>
      b.addEventListener('click', () => setCancelled(b.dataset.cancel, true))
    );
    Util.$$('[data-restore]').forEach((b) =>
      b.addEventListener('click', () => setCancelled(b.dataset.restore, false))
    );
    Util.$$('[data-select]').forEach((box) =>
      box.addEventListener('change', () => {
        box.checked ? selected.add(box.dataset.select) : selected.delete(box.dataset.select);
        paintBulkBar();
      })
    );
  }

  /** Applies the returned rows to local state and repaints. */
  function absorb(updated) {
    const byId = new Map(updated.map((u) => [u.id, u]));
    sessions = sessions.map((s) => byId.get(s.id) || s);
    selected.clear();
    render();
  }

  function describeError(error) {
    if (!error) return 'Unknown error';
    return [error.message || String(error), error.details || '', error.code ? `code ${error.code}` : '']
      .filter(Boolean)
      .join(' · ');
  }

  /** Bulk edit: only the fields the owner fills in are applied. */
  function openBulkEdit() {
    const chosen = selectedSessions();
    if (!chosen.length) return;

    const hasSlots = sessionExtras.includes('available_slots');
    const hasInstructor = sessionExtras.includes('instructor_name');

    Util.openModal({
      title: 'Edit selected sessions',
      subtitle: `${chosen.length} session${chosen.length === 1 ? '' : 's'} will be updated`,
      body: `
        <form id="bulk-form" class="space-y-4" novalidate>
          <div>
            <label class="label" for="b-spots">Available spots</label>
            <input class="field" id="b-spots" name="available_slots" type="number" min="0" max="500" step="1"
                   placeholder="Leave empty to keep as is" ${hasSlots ? '' : 'disabled'} />
            ${
              hasSlots
                ? ''
                : `<p class="mt-1.5 text-xs text-muted">No <span class="font-mono text-[11px]">class_sessions.available_slots</span> column, so spots can't be set here.</p>`
            }
          </div>
          <div>
            <label class="label" for="b-instructor">Instructor name</label>
            <input class="field" id="b-instructor" name="instructor_name" maxlength="120"
                   placeholder="Leave empty to keep as is" ${hasInstructor ? '' : 'disabled'} />
            ${
              hasInstructor
                ? ''
                : `<p class="mt-1.5 text-xs text-muted">No <span class="font-mono text-[11px]">class_sessions.instructor_name</span> column, so the instructor can't be set here.</p>`
            }
          </div>
          <p class="text-xs text-muted">Only the fields you fill in are changed. Everything else on these sessions stays as it is.</p>
          <p id="bulk-error" class="hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>
        </form>`,
      footer: `<div class="flex justify-end gap-2">
          <button type="button" data-modal-close class="btn-ghost">Cancel</button>
          <button type="submit" form="bulk-form" id="bulk-save" class="btn-primary">Apply to ${chosen.length}</button>
        </div>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#bulk-form');
        const errEl = root.querySelector('#bulk-error');
        const saveBtn = root.querySelector('#bulk-save');

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errEl.classList.add('hidden');

          const payload = {};
          const rawSpots = hasSlots ? form.available_slots.value.trim() : '';
          if (rawSpots !== '') {
            const spots = Number.parseInt(rawSpots, 10);
            if (!Number.isInteger(spots) || spots < 0) {
              errEl.textContent = 'Spots must be a whole number.';
              errEl.classList.remove('hidden');
              return;
            }
            payload.available_slots = spots;
          }
          const instructor = hasInstructor ? form.instructor_name.value.trim() : '';
          if (instructor !== '') payload.instructor_name = instructor;

          if (!Object.keys(payload).length) {
            errEl.textContent = 'Fill in spots or an instructor to apply a change.';
            errEl.classList.remove('hidden');
            return;
          }

          saveBtn.disabled = true;
          saveBtn.textContent = 'Applying…';
          try {
            const updated = await Data.updateSessions(chosen.map((s) => s.id), payload);
            absorb(updated);
            close();
            Util.toast(`${updated.length} session${updated.length === 1 ? '' : 's'} updated`);
          } catch (error) {
            saveBtn.disabled = false;
            saveBtn.textContent = `Apply to ${chosen.length}`;
            errEl.textContent = describeError(error);
            errEl.classList.remove('hidden');
          }
        });
      },
    });
  }

  async function bulkCancel() {
    const chosen = selectedSessions();
    if (!chosen.length) return;

    const live = chosen.filter((s) => !s.is_cancelled);
    if (!live.length) {
      Util.toast('Those sessions are already cancelled', 'info');
      return;
    }
    const booked = live.reduce((sum, s) => sum + (counts[s.id] || 0), 0);

    const ok = await Util.confirmDialog({
      title: `Cancel ${live.length} session${live.length === 1 ? '' : 's'}?`,
      message: booked
        ? `${booked} booking${booked === 1 ? '' : 's'} across these sessions will lose their class. Cancelling hides them from members — bookings are not refunded automatically.`
        : `These sessions will no longer be bookable.`,
      confirmLabel: `Cancel ${live.length}`,
    });
    if (!ok) return;

    try {
      const updated = await Data.updateSessions(live.map((s) => s.id), { is_cancelled: true });
      absorb(updated);
      Util.toast(`${updated.length} session${updated.length === 1 ? '' : 's'} cancelled`);
    } catch (error) {
      Util.toast(describeError(error), 'error');
    }
  }

  async function setCancelled(id, cancelled) {
    const s = sessions.find((x) => x.id === id);
    if (cancelled) {
      const booked = counts[id] || 0;
      const ok = await Util.confirmDialog({
        title: 'Cancel this session?',
        message: booked
          ? `${booked} member${booked === 1 ? ' has' : 's have'} booked ${
              s.classes?.name || 'this class'
            } on ${Util.fmtDate(s.starts_at)}. Cancelling hides it from members — their bookings are not refunded automatically.`
          : `${s.classes?.name || 'This class'} on ${Util.fmtDate(
              s.starts_at
            )} will no longer be bookable.`,
        confirmLabel: 'Cancel session',
      });
      if (!ok) return;
    }

    try {
      const updated = await Data.updateSession(id, { is_cancelled: cancelled });
      sessions = sessions.map((x) => (x.id === id ? updated : x));
      render();
      Util.toast(cancelled ? 'Session cancelled' : 'Session restored');
    } catch (err) {
      Util.toast(err.message, 'error');
    }
  }

  function openForm(existing) {
    const isEdit = !!existing;
    const s = existing || {};
    const bookable = classes.filter((c) => c.is_active || c.id === s.class_id);

    if (!bookable.length) {
      Util.openModal({
        title: 'No active classes',
        body: `<p class="text-sm leading-relaxed text-ink/70">Sessions are scheduled against a class. Create an active class first, then come back to schedule it.</p>`,
        footer: `<div class="flex justify-end gap-2">
            <button type="button" data-modal-close class="btn-ghost">Close</button>
            <a href="classes.html" class="btn-primary">Go to Classes</a>
          </div>`,
      });
      return;
    }

    const defaultStart = (() => {
      const d = new Date();
      d.setMinutes(0, 0, 0);
      d.setHours(d.getHours() + 1);
      return d;
    })();

    Util.openModal({
      title: isEdit ? 'Edit session' : 'Add session',
      subtitle: isEdit ? s.classes?.name : 'Schedule a class time.',
      body: `
        <form id="session-form" class="space-y-4" novalidate>
          <div>
            <label class="label" for="f-class">Class</label>
            <select class="field" id="f-class" name="class_id" required>
              ${bookable
                .map(
                  (c) =>
                    `<option value="${c.id}" ${c.id === s.class_id ? 'selected' : ''}>${Util.escapeHtml(
                      c.name
                    )}${c.is_active ? '' : ' (archived)'}</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="label" for="f-start">Date &amp; time</label>
            <input class="field" id="f-start" name="starts_at" type="datetime-local" required
                   value="${Util.toLocalInput(s.starts_at || defaultStart)}" />
          </div>
          <div>
            <label class="label" for="f-spots">Spots</label>
            <input class="field" id="f-spots" type="number" disabled value="" />
            <p class="mt-1.5 text-xs text-muted">
              Capacity comes from the class itself, so every session of a class shares it.
              <a href="classes.html" class="font-medium text-burgundy hover:underline">Edit the class</a> to change it.
            </p>
          </div>
          ${
            isEdit && s.is_cancelled
              ? `<label class="flex items-start gap-3 rounded-2xl border border-ink/[0.07] bg-sand px-4 py-3">
                   <input type="checkbox" id="f-restore" class="mt-0.5 h-4 w-4 accent-[#50212B]" />
                   <span>
                     <span class="block text-sm font-medium text-ink">Restore this session</span>
                     <span class="block text-xs text-muted">Make it bookable again.</span>
                   </span>
                 </label>`
              : ''
          }
          <p id="form-error" class="hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>
        </form>`,
      footer: `<div class="flex justify-end gap-2">
          <button type="button" data-modal-close class="btn-ghost">Cancel</button>
          <button type="submit" form="session-form" id="save" class="btn-primary">${
            isEdit ? 'Save changes' : 'Add session'
          }</button>
        </div>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#session-form');
        const errEl = root.querySelector('#form-error');
        const saveBtn = root.querySelector('#save');
        const spotsEl = root.querySelector('#f-spots');
        const classEl = root.querySelector('#f-class');

        const syncSpots = () => {
          const chosen = classes.find((c) => c.id === classEl.value);
          spotsEl.value = chosen?.max_capacity ?? '';
        };
        classEl.addEventListener('change', syncSpots);
        syncSpots();

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errEl.classList.add('hidden');

          const startsAt = form.starts_at.value;
          if (!startsAt) {
            errEl.textContent = 'Pick a date and time.';
            errEl.classList.remove('hidden');
            return;
          }
          const when = new Date(startsAt);
          if (isNaN(when.getTime())) {
            errEl.textContent = 'That date and time is not valid.';
            errEl.classList.remove('hidden');
            return;
          }

          const payload = { class_id: classEl.value, starts_at: when.toISOString() };
          const restoreEl = root.querySelector('#f-restore');
          if (restoreEl?.checked) payload.is_cancelled = false;

          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving…';
          try {
            if (isEdit) {
              const updated = await Data.updateSession(s.id, payload);
              sessions = sessions.map((x) => (x.id === updated.id ? updated : x));
              Util.toast('Session updated');
            } else {
              const created = await Data.createSession({ ...payload, is_cancelled: false });
              sessions = [...sessions, created].sort(
                (a, b) => new Date(a.starts_at) - new Date(b.starts_at)
              );
              Util.toast('Session added');
            }
            render();
            close();
          } catch (err) {
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? 'Save changes' : 'Add session';
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
          }
        });
      },
    });
  }

  paintTabs();
  paintFilters();
  try {
    // Detect the optional columns first so the rows carry available_slots /
    // instructor_name for the bulk editor.
    sessionExtras = await Data.detectSessionColumns();
    [classes, sessions] = await Promise.all([
      Data.listClasses(studio.id),
      Data.listSessions(studio.id, { ascending: true }),
    ]);
    counts = Data.countBySession(await Data.bookingsForSessions(sessions.map((s) => s.id)));
    render();
  } catch (err) {
    Util.setHtml('#list', Util.errorState(err.message));
  }
})();
