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

    <div id="list" class="mt-5">${Util.skeleton(5)}</div>`;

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
