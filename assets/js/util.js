/* Small shared helpers: formatting, date ranges, DOM, toasts, modals. */
window.Util = (function () {
  const pad = (n) => String(n).padStart(2, '0');

  function escapeHtml(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
  }

  /* ---------- dates (all local time) ---------- */

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function toDate(value) {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function fmtDate(value) {
    const d = toDate(value);
    if (!d) return '—';
    return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }

  function fmtShortDate(value) {
    const d = toDate(value);
    if (!d) return '—';
    return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  }

  function fmtTime(value) {
    const d = toDate(value);
    if (!d) return '—';
    let h = d.getHours();
    const suffix = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${pad(d.getMinutes())}${suffix}`;
  }

  function fmtDateTime(value) {
    const d = toDate(value);
    if (!d) return '—';
    return `${fmtDate(d)} · ${fmtTime(d)}`;
  }

  /** Relative label for upcoming/past sessions, e.g. "in 3 days", "2 hours ago". */
  function relative(value) {
    const d = toDate(value);
    if (!d) return '';
    const diff = d.getTime() - Date.now();
    const abs = Math.abs(diff);
    const mins = Math.round(abs / 60000);
    const hours = Math.round(abs / 3600000);
    const days = Math.round(abs / 86400000);
    let text;
    if (mins < 60) text = `${mins} min`;
    else if (hours < 24) text = `${hours} hr${hours === 1 ? '' : 's'}`;
    else text = `${days} day${days === 1 ? '' : 's'}`;
    return diff >= 0 ? `in ${text}` : `${text} ago`;
  }

  /** Value for an <input type="datetime-local"> in local time. */
  function toLocalInput(value) {
    const d = toDate(value) || new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  }

  /** Monday 00:00 through the following Monday 00:00. */
  function weekRange(from = new Date()) {
    const start = new Date(from);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end };
  }

  /** First day of the month 00:00 through the first day of next month. */
  function monthRange(from = new Date()) {
    const start = new Date(from.getFullYear(), from.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(from.getFullYear(), from.getMonth() + 1, 1, 0, 0, 0, 0);
    return { start, end };
  }

  function monthLabel(from = new Date()) {
    return `${['January','February','March','April','May','June','July','August','September','October','November','December'][from.getMonth()]} ${from.getFullYear()}`;
  }

  function inRange(value, range) {
    const d = toDate(value);
    return !!d && d >= range.start && d < range.end;
  }

  /* ---------- bookings ---------- */

  /** A booking counts toward spots + earnings unless it was cancelled. */
  function isActiveBooking(booking) {
    if (!booking) return false;
    if (booking.cancelled_at) return false;
    return String(booking.status || '').toLowerCase() !== 'cancelled';
  }

  function statusBadge(status) {
    const key = String(status || 'unknown').toLowerCase();
    const styles = {
      confirmed: 'bg-emerald-50 text-emerald-700',
      booked: 'bg-emerald-50 text-emerald-700',
      completed: 'bg-cream text-burgundy',
      attended: 'bg-cream text-burgundy',
      pending: 'bg-amber-50 text-amber-700',
      cancelled: 'bg-rose-50 text-rose-700',
      'no_show': 'bg-sand text-muted',
    };
    const cls = styles[key] || 'bg-sand text-muted';
    const label = key.replace(/_/g, ' ');
    return `<span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cls}">${escapeHtml(
      label
    )}</span>`;
  }

  /* ---------- DOM ---------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function setHtml(target, html) {
    const node = typeof target === 'string' ? $(target) : target;
    if (node) node.innerHTML = html;
    return node;
  }

  /** Skeleton rows while a table loads. */
  function skeleton(rows = 3) {
    return Array.from({ length: rows })
      .map(() => `<div class="mb-3 h-16 animate-pulse rounded-2xl bg-white/80"></div>`)
      .join('');
  }

  function emptyState(title, hint) {
    return `<div class="card px-6 py-14 text-center">
      <div class="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-sand text-muted">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      </div>
      <p class="font-medium text-ink">${escapeHtml(title)}</p>
      ${hint ? `<p class="mx-auto mt-1 max-w-sm text-sm text-muted">${escapeHtml(hint)}</p>` : ''}
    </div>`;
  }

  function errorState(message) {
    return `<div class="rounded-3xl bg-rose-50 px-6 py-5 text-sm text-rose-800">
      <p class="font-medium">Couldn't load this data</p>
      <p class="mt-1 text-rose-700/80">${escapeHtml(message)}</p>
    </div>`;
  }

  /* ---------- toast ---------- */

  function toast(message, kind = 'success') {
    let host = $('#toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4';
      document.body.appendChild(host);
    }
    const tone =
      kind === 'error'
        ? 'bg-rose-700 text-white'
        : kind === 'info'
        ? 'bg-ink text-cream'
        : 'bg-burgundy text-cream';
    const node = document.createElement('div');
    node.className = `pointer-events-none max-w-md rounded-full px-5 py-2.5 text-sm shadow-lg shadow-ink/10 toast-in ${tone}`;
    node.textContent = message;
    host.appendChild(node);
    setTimeout(() => {
      node.classList.add('toast-out');
      setTimeout(() => node.remove(), 250);
    }, 3200);
  }

  /* ---------- modal ---------- */

  /**
   * Opens a modal. `render` receives the body element; resolve/close via the
   * returned handle or the built-in close affordances.
   */
  function openModal({ title, subtitle, body, footer, onMount, size = 'md' }) {
    const host = document.createElement('div');
    host.className =
      'fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm px-0 sm:px-4 modal-fade';
    const width = size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg';
    host.innerHTML = `
      <div class="modal-rise max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-3xl bg-white shadow-2xl shadow-ink/25 sm:rounded-[1.75rem]">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-ink/[0.07] bg-white px-6 py-5">
          <div>
            <h2 class="text-lg font-semibold text-ink">${escapeHtml(title || '')}</h2>
            ${subtitle ? `<p class="mt-0.5 text-sm text-muted">${escapeHtml(subtitle)}</p>` : ''}
          </div>
          <button type="button" data-modal-close class="icon-btn -mr-1 -mt-1 h-9 w-9 border-transparent bg-sand" aria-label="Close">
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>
          </button>
        </div>
        <div data-modal-body class="px-6 py-5">${body || ''}</div>
        ${footer ? `<div class="sticky bottom-0 border-t border-ink/[0.07] bg-white px-6 py-4">${footer}</div>` : ''}
      </div>`;

    function close() {
      host.classList.add('modal-closing');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => host.remove(), 180);
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    host.addEventListener('click', (e) => {
      if (e.target === host || e.target.closest('[data-modal-close]')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(host);

    const bodyEl = $('[data-modal-body]', host);
    if (onMount) onMount({ root: host, body: bodyEl, close });
    const firstField = host.querySelector('input, select, textarea');
    if (firstField) firstField.focus();

    return { root: host, body: bodyEl, close };
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirm', tone = 'danger' }) {
    return new Promise((resolve) => {
      const btnTone =
        tone === 'danger'
          ? 'bg-rose-700 hover:bg-rose-800 text-white'
          : 'bg-burgundy hover:bg-burgundy/90 text-cream';
      const handle = openModal({
        title,
        body: `<p class="text-sm leading-relaxed text-ink/70">${escapeHtml(message)}</p>`,
        footer: `<div class="flex justify-end gap-2">
            <button type="button" data-modal-close class="rounded-full px-4 py-2 text-sm font-medium text-ink/65 transition hover:bg-ink/5">Keep it</button>
            <button type="button" data-confirm class="rounded-full px-4 py-2 text-sm font-medium transition ${btnTone}">${escapeHtml(
          confirmLabel
        )}</button>
          </div>`,
        onMount: ({ root, close }) => {
          root.querySelector('[data-confirm]').addEventListener('click', () => {
            resolve(true);
            close();
          });
          root.addEventListener('click', (e) => {
            if (e.target === root || e.target.closest('[data-modal-close]')) resolve(false);
          });
        },
      });
      handle.root.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') resolve(false);
      });
    });
  }

  function num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  return {
    escapeHtml, fmtDate, fmtShortDate, fmtTime, fmtDateTime, relative, toLocalInput,
    weekRange, monthRange, monthLabel, inRange, toDate,
    isActiveBooking, statusBadge,
    $, $$, setHtml, skeleton, emptyState, errorState,
    toast, openModal, confirmDialog, num,
  };
})();
