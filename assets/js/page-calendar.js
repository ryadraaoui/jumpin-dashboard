/* Calendar: month and week schedule grids, built on CSS grid — no calendar
   library. Sessions are read through classes.studio_id like everywhere else,
   and every create / edit / delete mutates local state and repaints, so the
   grid never needs a page reload. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('calendar', { studio, user });

  /* ---------- constants ---------- */

  const DISCIPLINE_COLORS = {
    yoga: '#4F6F5B',
    pilates: '#7B5E7B',
    boxe: '#50212B',
    cycling: '#B4622D',
    dance: '#A63D5C',
    wellness: '#3F6D7A',
    hiit: '#B08127',
  };
  const FALLBACK_COLOR = '#6B5F58';
  const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const HOUR_PX = 56;
  const DAY_MS = 86400000;
  const DEFAULT_HOUR = 9;

  // Recurrence — Monday first, mapped to JS getDay() numbers.
  const RECURRENCE_DAYS = [
    { label: 'Lun', day: 1 },
    { label: 'Mar', day: 2 },
    { label: 'Mer', day: 3 },
    { label: 'Jeu', day: 4 },
    { label: 'Ven', day: 5 },
    { label: 'Sam', day: 6 },
    { label: 'Dim', day: 0 },
  ];
  const MAX_OCCURRENCES = 200;

  const view = Util.$('#view');

  /* ---------- state ---------- */

  let mode = 'month'; // month | week
  let cursor = startOfDay(new Date());
  let classes = [];
  let sessions = [];
  let counts = {};
  let extras = []; // optional class_sessions columns that actually exist
  let loading = true;
  let loadToken = 0;
  let selectMode = false; // clicking a session picks it instead of opening it
  const selected = new Set(); // session ids ticked for bulk actions

  /* ---------- date helpers ---------- */

  function startOfDay(value) {
    const d = new Date(value);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function addDays(value, n) {
    const d = new Date(value);
    d.setDate(d.getDate() + n);
    return d;
  }
  function mondayOf(value) {
    const d = startOfDay(value);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function sameDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }
  function dayKey(value) {
    const d = new Date(value);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }
  /** Minutes since local midnight. */
  function minutesOf(value) {
    const d = new Date(value);
    return d.getHours() * 60 + d.getMinutes();
  }
  /** "6pm" / "6:30pm" — the ":00" is noise on a chip. */
  function chipTime(value) {
    return Util.fmtTime(value).replace(':00', '');
  }
  function dateInputValue(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  function timeInputValue(d) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /** "12 août 2026" — the recurrence UI is French. */
  function frDate(value) {
    return new Date(value).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  /**
   * Every occurrence between `start` and `until` (both inclusive), each keeping
   * the start's time of day. `days` holds getDay() numbers for custom mode.
   * Stops one past MAX_OCCURRENCES so the caller can detect an overlong range.
   */
  function occurrenceDates(start, until, mode, days) {
    if (mode === 'once') return [start];
    const out = [];
    const last = startOfDay(until);
    let day = startOfDay(start);

    while (day <= last && out.length <= MAX_OCCURRENCES) {
      const dow = day.getDay();
      const take =
        mode === 'daily' ||
        (mode === 'weekly' && dow === start.getDay()) ||
        (mode === 'custom' && days.includes(dow));
      if (take) {
        const occurrence = new Date(day);
        occurrence.setHours(start.getHours(), start.getMinutes(), 0, 0);
        out.push(occurrence);
      }
      day = addDays(day, 1);
    }
    return out;
  }

  /** The span the current view covers. */
  function range() {
    if (mode === 'week') {
      const start = mondayOf(cursor);
      return { start, end: addDays(start, 7), weeks: 1 };
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = mondayOf(first);
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const offset = Math.round((first - start) / DAY_MS);
    const weeks = Math.ceil((offset + daysInMonth) / 7);
    return { start, end: addDays(start, weeks * 7), weeks };
  }

  /* ---------- session helpers ---------- */

  const byId = (id) => sessions.find((s) => s.id === id);
  const classOf = (s) => s.classes || {};
  // Per-session available_slots wins when the column exists; otherwise the
  // class's own capacity is all there is.
  const capacityOf = (s) => Util.num(s.available_slots ?? classOf(s).max_capacity);
  const bookedOf = (s) => counts[s.id] || 0;
  const freeOf = (s) => Math.max(0, capacityOf(s) - bookedOf(s));
  const durationOf = (s) => Util.num(classOf(s).duration_minutes) || 60;
  const colorOf = (s) =>
    DISCIPLINE_COLORS[String(classOf(s).discipline || '').toLowerCase()] || FALLBACK_COLOR;

  function byDay() {
    const map = new Map();
    for (const s of sessions) {
      const key = dayKey(s.starts_at);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
    }
    return map;
  }

  function sessionTitle(s) {
    const cap = capacityOf(s);
    const spots = cap ? `${freeOf(s)} of ${cap} spots left` : `${bookedOf(s)} booked`;
    return `${classOf(s).name || 'Class'} · ${Util.fmtTime(s.starts_at)} · ${spots}${
      s.is_cancelled ? ' · cancelled' : ''
    }`;
  }

  /* ---------- chrome ---------- */

  view.innerHTML = `
    ${Shell.pageHeader({
      title: 'Calendar',
      subtitle: 'Your whole schedule. Click any day or time slot to add a session.',
      action: `<button id="add" class="btn-primary">
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>
          Add session
        </button>`,
    })}

    <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <div class="flex items-center overflow-hidden rounded-full border border-ink/[0.07] bg-white">
          <button id="prev" class="rounded-l-full px-3 py-2 text-muted transition hover:bg-ink/5 hover:text-ink" aria-label="Previous">
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-6 6 6 6"/></svg>
          </button>
          <button id="next" class="rounded-r-full border-l border-ink/10 px-3 py-2 text-muted transition hover:bg-ink/5 hover:text-ink" aria-label="Next">
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4l6 6-6 6"/></svg>
          </button>
        </div>
        <button id="today" class="btn-soft">Today</button>
        <p id="range-label" class="ml-1 font-display text-lg font-semibold tracking-tight text-ink sm:text-xl"></p>
      </div>

      <div class="flex items-center gap-2">
        <button id="select-mode" class="btn-soft">Select</button>
        <div class="segment">
          <button data-mode="month" class="segment-item">Month</button>
          <button data-mode="week" class="segment-item">Week</button>
        </div>
      </div>
    </div>

    <div id="legend" class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"></div>
    <div id="cal" class="mt-4 pb-24"></div>

    <div id="bulk-bar" class="pointer-events-none fixed inset-x-0 bottom-5 z-30 hidden justify-center px-4">
      <div class="pointer-events-auto flex flex-wrap items-center gap-3 rounded-full bg-ink px-4 py-3 text-cream shadow-2xl shadow-ink/30">
        <span id="bulk-count" class="pl-2 text-sm font-medium"></span>
        <button type="button" id="bulk-edit" class="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium transition hover:bg-white/20">Edit selected</button>
        <button type="button" id="bulk-cancel" class="rounded-full bg-rose-500/90 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-rose-500">Cancel selected</button>
        <button type="button" id="bulk-clear" class="rounded-full px-3 py-1.5 text-sm text-cream/70 transition hover:text-cream" aria-label="Clear selection">Clear</button>
      </div>
    </div>`;

  const calEl = Util.$('#cal');

  Util.$('#add').addEventListener('click', () => openForm({}));
  Util.$('#today').addEventListener('click', () => {
    cursor = startOfDay(new Date());
    load();
  });
  Util.$('#prev').addEventListener('click', () => step(-1));
  Util.$('#next').addEventListener('click', () => step(1));
  Util.$$('[data-mode]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (mode === btn.dataset.mode) return;
      mode = btn.dataset.mode;
      paintModes();
      load();
    })
  );

  function step(direction) {
    cursor =
      mode === 'week'
        ? addDays(cursor, 7 * direction)
        : new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1);
    load();
  }

  /* ---------- bulk selection ---------- */

  Util.$('#select-mode').addEventListener('click', () => {
    selectMode = !selectMode;
    if (!selectMode) selected.clear();
    paintSelectMode();
    renderCalendar();
  });
  Util.$('#bulk-clear').addEventListener('click', () => {
    selected.clear();
    paintBulkBar();
    renderCalendar();
  });
  Util.$('#bulk-edit').addEventListener('click', openBulkEdit);
  Util.$('#bulk-cancel').addEventListener('click', bulkCancel);

  function paintSelectMode() {
    const btn = Util.$('#select-mode');
    btn.textContent = selectMode ? 'Done selecting' : 'Select';
    btn.className = selectMode ? 'btn-primary py-2' : 'btn-soft';
  }

  function paintBulkBar() {
    const bar = Util.$('#bulk-bar');
    const count = selected.size;
    bar.classList.toggle('hidden', count === 0);
    bar.classList.toggle('flex', count > 0);
    Util.$('#bulk-count').textContent = `${count} selected`;
  }

  /** Selection only ever covers sessions loaded for the visible range. */
  function pruneSelection() {
    const here = new Set(sessions.map((s) => s.id));
    for (const id of [...selected]) if (!here.has(id)) selected.delete(id);
  }

  const selectedSessions = () => sessions.filter((s) => selected.has(s.id));

  /** Applies returned rows to local state and repaints. */
  function absorb(updated) {
    const byKey = new Map(updated.map((u) => [u.id, u]));
    sessions = sessions.map((s) => byKey.get(s.id) || s);
    selected.clear();
    paintBulkBar();
    renderCalendar();
  }

  function openBulkEdit() {
    const chosen = selectedSessions();
    if (!chosen.length) return;

    const hasSlotsCol = hasSlots();
    const hasInstructorCol = hasInstructor();

    Util.openModal({
      title: 'Edit selected sessions',
      subtitle: `${chosen.length} session${chosen.length === 1 ? '' : 's'} will be updated`,
      body: `
        <form id="bulk-form" class="space-y-4" novalidate>
          <div>
            <label class="label" for="b-spots">Available spots</label>
            <input class="field" id="b-spots" name="available_slots" type="number" min="0" max="500" step="1"
                   placeholder="Leave empty to keep as is" ${hasSlotsCol ? '' : 'disabled'} />
            ${
              hasSlotsCol
                ? ''
                : `<p class="mt-1.5 text-xs text-muted">No <span class="font-mono text-[11px]">class_sessions.available_slots</span> column, so spots can't be set here.</p>`
            }
          </div>
          <div>
            <label class="label" for="b-instructor">Instructor name</label>
            <input class="field" id="b-instructor" name="instructor_name" maxlength="120"
                   placeholder="Leave empty to keep as is" ${hasInstructorCol ? '' : 'disabled'} />
            ${
              hasInstructorCol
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
          const rawSpots = hasSlotsCol ? form.available_slots.value.trim() : '';
          if (rawSpots !== '') {
            const spots = Number.parseInt(rawSpots, 10);
            if (!Number.isInteger(spots) || spots < 0) {
              errEl.textContent = 'Spots must be a whole number.';
              errEl.classList.remove('hidden');
              return;
            }
            payload.available_slots = spots;
          }
          const instructor = hasInstructorCol ? form.instructor_name.value.trim() : '';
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
    const booked = live.reduce((sum, s) => sum + bookedOf(s), 0);

    const ok = await Util.confirmDialog({
      title: `Cancel ${live.length} session${live.length === 1 ? '' : 's'}?`,
      message: booked
        ? `${booked} booking${booked === 1 ? '' : 's'} across these sessions will lose their class. Cancelling hides them from members — bookings are not refunded automatically.`
        : 'These sessions will no longer be bookable.',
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

  function paintModes() {
    Util.$$('[data-mode]').forEach((btn) => {
      const on = btn.dataset.mode === mode;
      btn.className = `segment-item ${on ? 'is-active' : ''}`;
    });
  }

  function paintLabel() {
    const { start, end } = range();
    const last = addDays(end, -1);
    Util.$('#range-label').textContent =
      mode === 'month'
        ? `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`
        : `${Util.fmtShortDate(start)} – ${Util.fmtShortDate(last)} ${last.getFullYear()}`;
  }

  function paintLegend() {
    const used = [...new Set(classes.map((c) => String(c.discipline || '').trim()).filter(Boolean))];
    Util.setHtml(
      '#legend',
      used.length
        ? used
            .map((d) => {
              const color = DISCIPLINE_COLORS[d.toLowerCase()] || FALLBACK_COLOR;
              return `<span class="flex items-center gap-1.5 text-xs text-muted">
                <span class="h-2.5 w-2.5 rounded-full" style="background:${color}"></span>
                ${Util.escapeHtml(d)}
              </span>`;
            })
            .join('')
        : ''
    );
  }

  /* ---------- month grid ---------- */

  function chipHtml(s, visibility) {
    const color = colorOf(s);
    const free = capacityOf(s) ? freeOf(s) : null;
    // Stacked on a narrow phone column, one line from sm up.
    return `<button type="button" data-session="${s.id}" title="${Util.escapeHtml(sessionTitle(s))}"
      class="${visibility} w-full min-w-0 flex-col items-start overflow-hidden rounded-md border-l-[3px] px-1 py-[3px] text-left text-[10px] leading-tight transition hover:brightness-[0.97] sm:flex-row sm:items-center sm:gap-1 sm:px-1.5 sm:text-xs ${
        s.is_cancelled ? 'opacity-50 line-through' : ''
      } ${selected.has(s.id) ? 'ring-2 ring-ink' : ''}"
      style="border-color:${color}; background:${color}1A">
      <span class="shrink-0 font-semibold" style="color:${color}">${Util.escapeHtml(
      chipTime(s.starts_at)
    )}</span>
      <span class="w-full min-w-0 truncate text-ink/85 sm:w-auto">${Util.escapeHtml(
        classOf(s).name || 'Class'
      )}</span>
      ${
        free === null
          ? ''
          : `<span class="ml-auto hidden shrink-0 tabular-nums text-muted/75 sm:inline">${free}</span>`
      }
    </button>`;
  }

  function monthGrid() {
    const { start, weeks } = range();
    const map = byDay();
    const today = new Date();
    const cells = [];

    for (let i = 0; i < weeks * 7; i++) {
      const date = addDays(start, i);
      const inMonth = date.getMonth() === cursor.getMonth();
      const isToday = sameDay(date, today);
      const list = map.get(dayKey(date)) || [];
      const moreMobile = list.length - 2;
      const moreDesktop = list.length - 3;

      cells.push(`<div data-day="${date.toISOString()}"
        class="min-h-[5.75rem] min-w-0 cursor-pointer overflow-hidden border-b border-r border-ink/[0.08] p-1 transition [&:nth-child(7n)]:border-r-0 hover:bg-burgundy/[0.03] sm:min-h-[7.5rem] sm:p-1.5 ${
          inMonth ? '' : 'bg-ink/[0.02]'
        }">
        <div class="mb-1 flex items-center justify-between px-0.5">
          <span class="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-xs ${
            isToday
              ? 'bg-burgundy font-semibold text-cream'
              : inMonth
              ? 'font-medium text-ink/70'
              : 'text-muted/50'
          }">${date.getDate()}</span>
          ${
            list.length
              ? `<span class="text-[10px] text-muted/60">${list.length}</span>`
              : ''
          }
        </div>
        <div class="space-y-[3px]">
          ${list
            .slice(0, 3)
            .map((s, i) => chipHtml(s, i === 2 ? 'hidden sm:flex' : 'flex'))
            .join('')}
          ${
            moreMobile > 0
              ? `<button type="button" data-more="${date.toISOString()}" class="w-full px-1 text-left text-[10px] font-medium text-muted/75 hover:text-ink sm:hidden">+${moreMobile} more</button>`
              : ''
          }
          ${
            moreDesktop > 0
              ? `<button type="button" data-more="${date.toISOString()}" class="hidden w-full px-1 text-left text-xs font-medium text-muted/75 hover:text-ink sm:block">+${moreDesktop} more</button>`
              : ''
          }
        </div>
      </div>`);
    }

    return `<div class="overflow-hidden card">
      <div class="grid grid-cols-7 border-b border-ink/[0.07] bg-white">
        ${WEEKDAYS.map(
          (d) =>
            `<div class="px-2 py-2 text-center text-[11px] font-medium uppercase tracking-wide text-muted/75">${d}</div>`
        ).join('')}
      </div>
      <div class="grid grid-cols-7">${cells.join('')}</div>
    </div>`;
  }

  /* ---------- week grid ---------- */

  /** Lays overlapping sessions side by side, Google-Calendar style. */
  function packDay(list) {
    const items = list.map((s) => ({
      s,
      start: minutesOf(s.starts_at),
      end: minutesOf(s.starts_at) + durationOf(s),
    }));
    items.sort((a, b) => a.start - b.start || a.end - b.end);

    let group = [];
    let groupEnd = -1;
    const flush = () => {
      if (!group.length) return;
      const colEnds = [];
      for (const it of group) {
        let col = colEnds.findIndex((end) => end <= it.start);
        if (col === -1) {
          col = colEnds.length;
          colEnds.push(it.end);
        } else {
          colEnds[col] = it.end;
        }
        it.col = col;
      }
      group.forEach((it) => (it.cols = colEnds.length));
      group = [];
      groupEnd = -1;
    };

    for (const it of items) {
      if (group.length && it.start >= groupEnd) flush();
      group.push(it);
      groupEnd = Math.max(groupEnd, it.end);
    }
    flush();
    return items;
  }

  function weekGrid() {
    const { start } = range();
    const map = byDay();
    const today = new Date();

    // Show the hours the studio actually uses, with a little air either side.
    let first = 8;
    let last = 20;
    for (const s of sessions) {
      first = Math.min(first, Math.floor(minutesOf(s.starts_at) / 60));
      last = Math.max(last, Math.ceil((minutesOf(s.starts_at) + durationOf(s)) / 60));
    }
    first = Math.max(0, first - 1);
    last = Math.min(24, last + 1);
    const hours = [];
    for (let h = first; h < last; h++) hours.push(h);
    const bodyHeight = hours.length * HOUR_PX;
    const cols = 'grid-template-columns: 3.25rem repeat(7, minmax(0, 1fr));';

    const head = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      const isToday = sameDay(date, today);
      return `<div class="border-l border-ink/[0.08] px-1 py-2 text-center">
        <p class="text-[11px] uppercase tracking-wide text-muted/75">${WEEKDAYS[i]}</p>
        <p class="mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-sm ${
          isToday ? 'bg-burgundy font-semibold text-cream' : 'font-medium text-ink/75'
        }">${date.getDate()}</p>
      </div>`;
    }).join('');

    const gutter = hours
      .map(
        (h) =>
          `<div class="relative border-b border-transparent pr-2 text-right text-[10px] text-muted/70" style="height:${HOUR_PX}px">
            <span class="absolute -top-[6px] right-2">${
              h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`
            }</span>
          </div>`
      )
      .join('');

    const columns = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      const items = packDay(map.get(dayKey(date)) || []);
      const blocks = items
        .map(({ s, start: mins, end, col, cols: n }) => {
          const top = ((mins - first * 60) / 60) * HOUR_PX;
          const height = Math.max(22, ((end - mins) / 60) * HOUR_PX - 2);
          const color = colorOf(s);
          const width = `calc(${100 / n}% - 4px)`;
          const left = `calc(${(col * 100) / n}% + 2px)`;
          const cap = capacityOf(s);
          return `<button type="button" data-session="${s.id}" title="${Util.escapeHtml(
            sessionTitle(s)
          )}"
            class="absolute overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-left transition hover:brightness-[0.97] ${
              s.is_cancelled ? 'opacity-50 line-through' : ''
            } ${selected.has(s.id) ? 'ring-2 ring-ink' : ''}"
            style="top:${top}px; height:${height}px; left:${left}; width:${width}; border-color:${color}; background:${color}1F">
            <span class="block truncate text-[11px] font-semibold leading-tight" style="color:${color}">${Util.escapeHtml(
            chipTime(s.starts_at)
          )}</span>
            <span class="block truncate text-[11px] leading-tight text-ink/85">${Util.escapeHtml(
              classOf(s).name || 'Class'
            )}</span>
            ${
              height > 46 && cap
                ? `<span class="block truncate text-[10px] leading-tight text-muted">${freeOf(
                    s
                  )} of ${cap} spots left</span>`
                : ''
            }
          </button>`;
        })
        .join('');

      return `<div data-daycol="${date.toISOString()}" data-first-hour="${first}" data-last-hour="${last}"
        class="relative cursor-pointer border-l border-ink/[0.08]"
        style="height:${bodyHeight}px; background-image: repeating-linear-gradient(to bottom, rgba(30,11,16,0.07) 0 1px, transparent 1px ${HOUR_PX}px);">
        ${blocks}
      </div>`;
    }).join('');

    return `<div class="overflow-hidden card">
      <div class="overflow-x-auto">
        <div class="min-w-[44rem]">
          <div class="grid border-b border-ink/10" style="${cols}">
            <div></div>
            ${head}
          </div>
          <div class="grid" style="${cols}">
            <div class="pt-[1px]">${gutter}</div>
            ${columns}
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------- render ---------- */

  function renderCalendar() {
    paintLabel();
    pruneSelection();
    paintBulkBar();
    if (loading) {
      calEl.innerHTML = `<div class="h-[28rem] animate-pulse rounded-2xl border border-ink/5 bg-white/70"></div>`;
      return;
    }
    calEl.innerHTML = mode === 'month' ? monthGrid() : weekGrid();
  }

  calEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-session]');
    if (chip) {
      const session = byId(chip.dataset.session);
      if (!session) return;
      if (selectMode) {
        const on = !selected.has(session.id);
        on ? selected.add(session.id) : selected.delete(session.id);
        // Toggle the ring in place — repainting the whole grid on every click
        // would detach the element under the pointer.
        chip.classList.toggle('ring-2', on);
        chip.classList.toggle('ring-ink', on);
        paintBulkBar();
        return;
      }
      openForm({ existing: session });
      return;
    }

    const more = e.target.closest('[data-more]');
    if (more) {
      openDayList(new Date(more.dataset.more));
      return;
    }

    // In select mode the empty areas do nothing — no accidental "add session".
    if (selectMode) return;

    const column = e.target.closest('[data-daycol]');
    if (column) {
      // Time slot: read the click position against the hour grid.
      const rect = column.getBoundingClientRect();
      const firstHour = Number(column.dataset.firstHour) || 0;
      const lastHour = Number(column.dataset.lastHour) || 24;
      const raw = firstHour * 60 + ((e.clientY - rect.top) / HOUR_PX) * 60;
      const minutes = Math.min(Math.max(Math.round(raw / 30) * 30, firstHour * 60), lastHour * 60 - 30);
      const slot = new Date(column.dataset.daycol);
      slot.setHours(0, minutes, 0, 0);
      openForm({ at: slot });
      return;
    }

    const cell = e.target.closest('[data-day]');
    if (cell) {
      const day = new Date(cell.dataset.day);
      day.setHours(DEFAULT_HOUR, 0, 0, 0);
      openForm({ at: day });
    }
  });

  /* ---------- loading ---------- */

  async function load() {
    const token = ++loadToken;
    loading = true;
    renderCalendar();

    const { start, end } = range();
    try {
      const rows = await Data.listSessions(studio.id, { from: start, to: end, ascending: true });
      const bookings = await Data.bookingsForSessions(rows.map((s) => s.id));
      if (token !== loadToken) return; // a newer navigation won
      sessions = rows;
      counts = Data.countBySession(bookings);
      loading = false;
      renderCalendar();
    } catch (error) {
      if (token !== loadToken) return;
      loading = false;
      paintLabel();
      calEl.innerHTML = Util.errorState(error.message || 'Could not load the schedule.');
    }
  }

  /* ---------- day list ("+N more") ---------- */

  function openDayList(date) {
    const list = (byDay().get(dayKey(date)) || []).slice();
    const handle = Util.openModal({
      title: Util.fmtDate(date),
      subtitle: `${list.length} session${list.length === 1 ? '' : 's'}`,
      body: `<div class="space-y-2">
        ${list
          .map((s) => {
            const color = colorOf(s);
            const cap = capacityOf(s);
            return `<button type="button" data-open="${s.id}"
              class="flex w-full items-center gap-3 rounded-2xl border border-ink/[0.07] bg-sand px-4 py-3 text-left transition hover:border-ink/25">
              <span class="h-8 w-1 shrink-0 rounded-full" style="background:${color}"></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-ink ${
                  s.is_cancelled ? 'line-through opacity-60' : ''
                }">${Util.escapeHtml(classOf(s).name || 'Class')}</span>
                <span class="block text-xs text-muted">${Util.escapeHtml(
                  Util.fmtTime(s.starts_at)
                )}${cap ? ` · ${freeOf(s)} of ${cap} spots left` : ''}</span>
              </span>
              <span class="shrink-0 text-xs font-medium text-burgundy">Edit</span>
            </button>`;
          })
          .join('')}
      </div>`,
      footer: `<div class="flex justify-between gap-2">
          <button type="button" data-modal-close class="btn-ghost">Close</button>
          <button type="button" id="day-add" class="btn-primary">Add session</button>
        </div>`,
      onMount: ({ root, close }) => {
        Util.$$('[data-open]', root).forEach((btn) =>
          btn.addEventListener('click', () => {
            const session = byId(btn.dataset.open);
            if (!session) return;
            if (selectMode) {
              selected.has(session.id) ? selected.delete(session.id) : selected.add(session.id);
              paintBulkBar();
              renderCalendar();
              close();
              return;
            }
            close();
            openForm({ existing: session });
          })
        );
        root.querySelector('#day-add').addEventListener('click', () => {
          const at = new Date(date);
          at.setHours(DEFAULT_HOUR, 0, 0, 0);
          close();
          openForm({ at });
        });
      },
    });
    return handle;
  }

  /* ---------- add / edit form ---------- */

  function describeError(error) {
    if (!error) return 'Unknown error';
    return [
      error.message || String(error),
      error.details || '',
      error.hint || '',
      error.code ? `code ${error.code}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }

  const hasInstructor = () => extras.includes('instructor_name');
  const hasImage = () => extras.includes('image_url');
  const hasSlots = () => extras.includes('available_slots');

  function openForm({ existing, at }) {
    const isEdit = !!existing;
    const s = existing || {};
    const bookable = classes.filter((c) => c.is_active || c.id === s.class_id);

    if (!bookable.length) {
      Util.openModal({
        title: 'No active classes',
        body: `<p class="text-sm leading-relaxed text-ink/70">Sessions are scheduled against a class. Create an active class first, then come back to the calendar.</p>`,
        footer: `<div class="flex justify-end gap-2">
            <button type="button" data-modal-close class="btn-ghost">Close</button>
            <a href="classes.html" class="btn-primary">Go to Classes</a>
          </div>`,
      });
      return;
    }

    const nextHour = () => {
      const d = new Date();
      d.setMinutes(0, 0, 0);
      d.setHours(d.getHours() + 1);
      return d;
    };
    const when = isEdit ? new Date(s.starts_at) : at || nextHour();
    const selectedId = s.class_id || bookable[0].id;
    const booked = isEdit ? bookedOf(s) : 0;

    Util.openModal({
      size: 'lg',
      title: isEdit ? 'Edit session' : 'Add session',
      subtitle: isEdit
        ? `${classOf(s).name || 'Class'} · ${Util.fmtDate(s.starts_at)}`
        : Util.fmtDate(when),
      body: `
        <form id="session-form" class="space-y-4" novalidate>
          <div>
            <label class="label" for="f-class">Class</label>
            <select class="field" id="f-class" name="class_id" required>
              ${bookable
                .map(
                  (c) =>
                    `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${Util.escapeHtml(
                      c.name
                    )}${c.discipline ? ` — ${Util.escapeHtml(c.discipline)}` : ''}${
                      c.is_active ? '' : ' (archived)'
                    }</option>`
                )
                .join('')}
            </select>
          </div>

          <div>
            <label class="label" for="f-instructor">Instructor name</label>
            <input class="field" id="f-instructor" name="instructor_name" maxlength="120"
                   placeholder="Who is teaching?" ${hasInstructor() ? '' : 'disabled'}
                   value="${Util.escapeHtml(s.instructor_name || '')}" />
            ${
              hasInstructor()
                ? ''
                : `<p class="mt-1.5 text-xs text-muted">No <span class="font-mono text-[11px]">class_sessions.instructor_name</span> column, so this can't be saved yet. Add it and the field turns on by itself.</p>`
            }
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="f-date">Date</label>
              <input class="field" id="f-date" name="date" type="date" required
                     value="${dateInputValue(when)}" />
            </div>
            <div>
              <label class="label" for="f-time">Start time</label>
              <input class="field" id="f-time" name="time" type="time" required step="300"
                     value="${timeInputValue(when)}" />
            </div>
          </div>

          ${
            isEdit
              ? ''
              : `<div>
                  <label class="label" for="f-recurrence">Récurrence</label>
                  <select class="field" id="f-recurrence" name="recurrence">
                    <option value="once" selected>Une seule fois</option>
                    <option value="weekly">Chaque semaine</option>
                    <option value="daily">Chaque jour</option>
                    <option value="custom">Jours personnalisés</option>
                  </select>
                </div>

                <div id="recurrence-panel" class="hidden space-y-4 rounded-2xl border border-ink/[0.07] bg-sand px-4 py-4">
                  <div id="recurrence-days" class="hidden">
                    <p class="label">Jours</p>
                    <div class="flex flex-wrap gap-1.5">
                      ${RECURRENCE_DAYS.map(
                        (d) => `<label class="cursor-pointer">
                          <input type="checkbox" class="peer sr-only" name="rec-day" value="${d.day}" />
                          <span class="inline-flex w-12 items-center justify-center rounded-full border border-ink/15 bg-white py-1.5 text-xs text-ink/70 transition hover:border-ink/30 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:font-medium peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/30">${d.label}</span>
                        </label>`
                      ).join('')}
                    </div>
                  </div>
                  <div>
                    <label class="label" for="f-until">End date</label>
                    <input class="field" id="f-until" name="until" type="date" />
                  </div>
                  <p id="recurrence-summary" class="text-xs text-muted"></p>
                </div>`
          }

          <div class="rounded-2xl border border-ink/[0.07] bg-sand px-4 py-4">
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="label" for="f-duration">Duration (min)</label>
                <input class="field" id="f-duration" name="duration_minutes" type="number" min="5" max="600" step="5" />
              </div>
              <div>
                <label class="label" for="f-spots">Spots</label>
                <input class="field" id="f-spots" name="available_slots" type="number" min="0" max="500" step="1" />
              </div>
              <div>
                <label class="label" for="f-credits">Credits</label>
                <input class="field" id="f-credits" name="credits_required" type="number" min="0" max="999" />
              </div>
            </div>
            <p class="mt-2.5 text-xs text-muted">
              ${
                hasSlots()
                  ? 'Spots are saved on this session as <span class="font-mono text-[11px]">available_slots</span>. Duration and credits live on the class, so editing those updates the class.'
                  : 'These three live on the class, not the session — <span class="font-mono text-[11px]">class_sessions</span> has no columns for them. Editing them here updates the class.'
              }
            </p>
            <p id="class-warning" class="mt-2 hidden rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900"></p>
          </div>

          <div>
            <label class="label" for="f-image">Class image</label>
            <input class="field" id="f-image" name="image" type="file" accept="image/*"
                   ${hasImage() ? '' : 'disabled'} />
            ${
              hasImage()
                ? `<p class="mt-1.5 text-xs text-muted">Optional — uploaded to the <span class="font-mono text-[11px]">class-images</span> bucket.</p>`
                : `<p class="mt-1.5 text-xs text-muted">No <span class="font-mono text-[11px]">class_sessions.image_url</span> column, so there is nowhere to store the upload yet.</p>`
            }
            ${
              s.image_url
                ? `<img src="${Util.escapeHtml(
                    s.image_url
                  )}" alt="" class="mt-2 h-24 w-full rounded-xl object-cover" />`
                : ''
            }
          </div>

          ${
            isEdit
              ? `<label class="flex items-start gap-3 rounded-2xl border border-ink/[0.07] bg-sand px-4 py-3">
                   <input type="checkbox" id="f-cancelled" class="mt-0.5 h-4 w-4 accent-[#50212B]" ${
                     s.is_cancelled ? 'checked' : ''
                   } />
                   <span>
                     <span class="block text-sm font-medium text-ink">Cancelled</span>
                     <span class="block text-xs text-muted">Hides it from members. Bookings are not refunded automatically.</span>
                   </span>
                 </label>`
              : ''
          }

          <p id="form-error" class="hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>
        </form>`,
      footer: `<div class="flex items-center justify-between gap-2">
          ${
            isEdit
              ? `<button type="button" id="delete" class="rounded-full px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50">Delete</button>`
              : '<span></span>'
          }
          <div class="flex gap-2">
            <button type="button" data-modal-close class="btn-ghost">Cancel</button>
            <button type="submit" form="session-form" id="save" class="btn-primary">${
              isEdit ? 'Save changes' : 'Add session'
            }</button>
          </div>
        </div>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#session-form');
        const errEl = root.querySelector('#form-error');
        const saveBtn = root.querySelector('#save');
        const classEl = root.querySelector('#f-class');
        const warnEl = root.querySelector('#class-warning');
        const durationEl = root.querySelector('#f-duration');
        const spotsEl = root.querySelector('#f-spots');
        const creditsEl = root.querySelector('#f-credits');

        const currentClass = () => classes.find((c) => c.id === classEl.value) || {};

        /* ---- recurrence (create only) ---- */

        const dateEl = root.querySelector('#f-date');
        const timeEl = root.querySelector('#f-time');
        const recurrenceEl = root.querySelector('#f-recurrence');
        const panelEl = root.querySelector('#recurrence-panel');
        const daysEl = root.querySelector('#recurrence-days');
        const untilEl = root.querySelector('#f-until');
        const summaryEl = root.querySelector('#recurrence-summary');

        const recurrenceMode = () => (recurrenceEl ? recurrenceEl.value : 'once');
        const selectedDays = () =>
          Util.$$('input[name="rec-day"]:checked', root).map((box) => Number(box.value));

        function startDate() {
          const value = new Date(`${dateEl.value}T${timeEl.value || '00:00'}`);
          return isNaN(value.getTime()) ? null : value;
        }

        function plannedDates() {
          const start = startDate();
          const mode = recurrenceMode();
          if (!start) return [];
          if (mode === 'once') return [start];
          if (!untilEl.value) return [];
          const until = new Date(`${untilEl.value}T00:00`);
          if (isNaN(until.getTime())) return [];
          return occurrenceDates(start, until, mode, selectedDays());
        }

        function summaryText(dates) {
          return `Cela créera ${dates.length} session${
            dates.length === 1 ? '' : 's'
          } entre le ${frDate(dates[0])} et le ${frDate(dates[dates.length - 1])}.`;
        }

        function updateSummary() {
          if (!recurrenceEl || recurrenceMode() === 'once') return;
          if (!untilEl.value) {
            summaryEl.textContent = 'Choisissez une date de fin.';
            return;
          }
          if (recurrenceMode() === 'custom' && !selectedDays().length) {
            summaryEl.textContent = 'Sélectionnez au moins un jour.';
            return;
          }
          const dates = plannedDates();
          if (!dates.length) {
            summaryEl.textContent = 'Aucune séance dans cette période.';
            return;
          }
          summaryEl.textContent =
            dates.length > MAX_OCCURRENCES
              ? `Trop de séances (${MAX_OCCURRENCES}+). Raccourcissez la période — ${MAX_OCCURRENCES} maximum.`
              : summaryText(dates);
        }

        function syncRecurrence() {
          if (!recurrenceEl) return;
          const mode = recurrenceMode();
          panelEl.classList.toggle('hidden', mode === 'once');
          daysEl.classList.toggle('hidden', mode !== 'custom');

          // Sensible starting point: four weeks out, and the start day preselected.
          if (mode !== 'once' && !untilEl.value && dateEl.value) {
            untilEl.value = dateInputValue(addDays(new Date(`${dateEl.value}T00:00`), 28));
          }
          if (mode === 'custom' && !selectedDays().length) {
            const start = startDate();
            const box = start && root.querySelector(`input[name="rec-day"][value="${start.getDay()}"]`);
            if (box) box.checked = true;
          }
          untilEl.min = dateEl.value || '';
          updateSummary();
        }

        if (recurrenceEl) {
          recurrenceEl.addEventListener('change', syncRecurrence);
          untilEl.addEventListener('change', updateSummary);
          [dateEl, timeEl].forEach((el) => el.addEventListener('change', syncRecurrence));
          Util.$$('input[name="rec-day"]', root).forEach((box) =>
            box.addEventListener('change', updateSummary)
          );
        }

        /** French confirmation before a series is written. */
        function confirmRecurrence(dates) {
          return new Promise((resolve) => {
            let settled = false;
            const done = (value) => {
              if (settled) return;
              settled = true;
              resolve(value);
            };
            const handle = Util.openModal({
              title: 'Sessions récurrentes',
              body: `<p class="text-sm leading-relaxed text-ink/70">${Util.escapeHtml(
                `${summaryText(dates)} Confirmer?`
              )}</p>`,
              footer: `<div class="flex justify-end gap-2">
                  <button type="button" data-modal-close class="btn-ghost">Annuler</button>
                  <button type="button" data-confirm class="btn-primary">Confirmer</button>
                </div>`,
              onMount: ({ root: dialog, close }) => {
                dialog.querySelector('[data-confirm]').addEventListener('click', () => {
                  done(true);
                  close();
                });
                dialog.addEventListener('click', (e) => {
                  if (e.target === dialog || e.target.closest('[data-modal-close]')) done(false);
                });
              },
            });
            handle.root.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') done(false);
            });
          });
        }

        /** The Spots input as an integer for class_sessions.available_slots.
            A blank or unparseable box falls back to this session's own value,
            then to the class capacity — a blank box must never write null over
            a real number. Returns null only when there is no number anywhere. */
        function readSpots() {
          const raw = String(spotsEl.value ?? '').trim();
          const typed = raw === '' ? NaN : Number.parseInt(raw, 10);
          if (Number.isInteger(typed) && typed >= 0) return typed;

          const fromSession = Number.parseInt(s.available_slots, 10);
          if (isEdit && Number.isInteger(fromSession) && fromSession >= 0) return fromSession;

          const fromClass = Number.parseInt(currentClass().max_capacity, 10);
          return Number.isInteger(fromClass) && fromClass >= 0 ? fromClass : null;
        }

        function fillFromClass(initial) {
          const c = currentClass();
          durationEl.value = c.duration_minutes ?? '';
          creditsEl.value = c.credits_required ?? '';
          // Keep this session's own spots on first paint; fall back to the
          // class capacity for a new session or a switched class.
          spotsEl.value =
            initial && hasSlots() && s.available_slots != null
              ? s.available_slots
              : c.max_capacity ?? '';
          paintWarning();
        }

        /** What the owner is about to change on the class itself.
            Spots only appear here when the session has nowhere of its own. */
        function classChanges() {
          const c = currentClass();
          const changes = {};
          const pairs = [
            ['duration_minutes', durationEl, 'duration'],
            ...(hasSlots() ? [] : [['max_capacity', spotsEl, 'spots']]),
            ['credits_required', creditsEl, 'credits'],
          ];
          for (const [key, el, label] of pairs) {
            const next = el.value === '' ? null : Number(el.value);
            const now = c[key] ?? null;
            if (next !== now) changes[key] = { value: next, label, from: now };
          }
          return changes;
        }

        function paintWarning() {
          const changes = classChanges();
          const keys = Object.keys(changes);
          if (!keys.length) {
            warnEl.classList.add('hidden');
            return;
          }
          const c = currentClass();
          warnEl.textContent = `${keys
            .map((k) => `${changes[k].label} ${changes[k].from ?? '—'} → ${changes[k].value ?? '—'}`)
            .join(', ')} — this applies to every session of ${c.name || 'this class'}.`;
          warnEl.classList.remove('hidden');
        }

        classEl.addEventListener('change', () => fillFromClass(false));
        [durationEl, spotsEl, creditsEl].forEach((el) => el.addEventListener('input', paintWarning));
        fillFromClass(true);

        function fail(error) {
          errEl.textContent = describeError(error);
          errEl.classList.remove('hidden');
          saveBtn.disabled = false;
          saveBtn.textContent = isEdit ? 'Save changes' : 'Add session';
        }

        /* ---- delete ---- */
        root.querySelector('#delete')?.addEventListener('click', async () => {
          const ok = await Util.confirmDialog({
            title: 'Delete this session?',
            message: booked
              ? `${booked} member${booked === 1 ? ' has' : 's have'} booked ${
                  classOf(s).name || 'this class'
                } on ${Util.fmtDate(s.starts_at)}. Deleting removes the session for good — cancelling instead keeps the record.`
              : `${classOf(s).name || 'This session'} on ${Util.fmtDate(
                  s.starts_at
                )} at ${Util.fmtTime(s.starts_at)} will be removed for good.`,
            confirmLabel: 'Delete session',
          });
          if (!ok) return;

          try {
            await Data.deleteSession(s.id);
            sessions = sessions.filter((x) => x.id !== s.id);
            renderCalendar();
            close();
            Util.toast('Session deleted');
          } catch (error) {
            console.log('Supabase delete error:', error);
            fail(error);
          }
        });

        /* ---- save ---- */
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errEl.classList.add('hidden');

          const date = form.date.value;
          const time = form.time.value;
          if (!date || !time) return fail({ message: 'Pick a date and a start time.' });
          const starts = new Date(`${date}T${time}`);
          if (isNaN(starts.getTime())) return fail({ message: 'That date and time is not valid.' });

          // Recurrence: resolve every occurrence and confirm before writing.
          const mode = recurrenceMode();
          let occurrences = [starts];
          if (mode !== 'once') {
            if (!untilEl.value) return fail({ message: 'Choisissez une date de fin pour la récurrence.' });
            const until = new Date(`${untilEl.value}T00:00`);
            if (isNaN(until.getTime())) return fail({ message: 'Date de fin invalide.' });
            if (startOfDay(until) < startOfDay(starts)) {
              return fail({ message: 'La date de fin doit être après la date de début.' });
            }
            if (mode === 'custom' && !selectedDays().length) {
              return fail({ message: 'Sélectionnez au moins un jour.' });
            }

            occurrences = occurrenceDates(starts, until, mode, selectedDays());
            if (!occurrences.length) {
              return fail({ message: 'Aucune séance ne tombe dans cette période.' });
            }
            if (occurrences.length > MAX_OCCURRENCES) {
              return fail({
                message: `Trop de séances (${MAX_OCCURRENCES}+). Raccourcissez la période — ${MAX_OCCURRENCES} maximum.`,
              });
            }
            if (!(await confirmRecurrence(occurrences))) return;
          }

          const changes = classChanges();
          const classPayload = {};
          for (const key of Object.keys(changes)) classPayload[key] = changes[key].value;

          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving…';

          const payload = { class_id: classEl.value, starts_at: starts.toISOString() };
          // The Spots field maps to class_sessions.available_slots.
          if (hasSlots()) payload.available_slots = readSpots();
          if (hasInstructor()) payload.instructor_name = form.instructor_name.value.trim() || null;
          if (isEdit) payload.is_cancelled = root.querySelector('#f-cancelled').checked;
          else payload.is_cancelled = false;

          console.log('class_sessions payload:', payload);
          console.log('spots field →', {
            rawInputValue: spotsEl.value,
            typeofRaw: typeof spotsEl.value,
            mappedTo: 'available_slots',
            sentValue: payload.available_slots,
            typeofSent: typeof payload.available_slots,
            columnDetected: hasSlots(),
            detectedOptionalColumns: extras,
            classCapacityFallback: currentClass().max_capacity,
          });

          const file = hasImage() ? form.image.files[0] : null;
          if (file) {
            saveBtn.textContent = 'Uploading image…';
            try {
              payload.image_url = await Data.uploadClassImage(studio.id, file);
            } catch (error) {
              // Storage, not the table — say so, or an AccessDenied here reads
              // as "the session insert failed".
              errEl.textContent = `Image upload to the class-images bucket failed — ${describeError(
                error
              )}. The session was not saved; remove the image to save without it.`;
              errEl.classList.remove('hidden');
              saveBtn.disabled = false;
              saveBtn.textContent = isEdit ? 'Save changes' : 'Add session';
              return;
            }
          }

          let seriesCount = 0;
          try {
            if (isEdit) {
              const updated = await Data.updateSession(s.id, payload);
              sessions = sessions.map((x) => (x.id === updated.id ? updated : x));
            } else if (occurrences.length > 1) {
              saveBtn.textContent = `Création de ${occurrences.length} sessions…`;
              const created = await Data.createSessions(
                occurrences.map((occurrence) => ({ ...payload, starts_at: occurrence.toISOString() }))
              );
              seriesCount = created.length;
            } else {
              const created = await Data.createSession(payload);
              sessions = [...sessions, created].sort(
                (a, b) => new Date(a.starts_at) - new Date(b.starts_at)
              );
              counts[created.id] = 0;
            }

            if (Object.keys(classPayload).length) {
              const updatedClass = await Data.updateClass(studio.id, classEl.value, classPayload);
              classes = classes.map((c) => (c.id === updatedClass.id ? updatedClass : c));
              // the embedded copy on every session of this class is now stale
              sessions = sessions.map((x) =>
                x.class_id === updatedClass.id ? { ...x, classes: { ...x.classes, ...updatedClass } } : x
              );
              paintLegend();
            }
          } catch (error) {
            console.log('Supabase session save error:', error);
            return fail(error);
          }

          const { start, end } = range();
          close();
          Util.toast(
            seriesCount
              ? `${seriesCount} sessions ajoutées`
              : isEdit
              ? 'Session updated'
              : 'Session added'
          );

          // Jump to the session if it landed outside the view we are looking at.
          if (starts < start || starts >= end) {
            cursor = startOfDay(starts);
            load();
          } else if (seriesCount) {
            load(); // a series spreads beyond local state — refetch the range
          } else {
            renderCalendar();
          }
        });
      },
    });
  }

  /* ---------- boot ---------- */

  paintModes();
  paintSelectMode();
  paintLabel();
  renderCalendar();

  try {
    const [loadedClasses, loadedExtras] = await Promise.all([
      Data.listClasses(studio.id),
      Data.detectSessionColumns(),
    ]);
    classes = loadedClasses;
    extras = loadedExtras;
    paintLegend();
  } catch (error) {
    loading = false;
    calEl.innerHTML = Util.errorState(error.message || 'Could not load your classes.');
    return;
  }

  load();
})();
