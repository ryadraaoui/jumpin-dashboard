/* Earnings: credits earned in a month, broken down by class.
   Cancelled bookings are excluded; a booking counts in the month it was made. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('earnings', { studio, user });

  const view = Util.$('#view');
  let cursor = new Date(); // any date inside the month being viewed

  view.innerHTML = `
    ${Shell.pageHeader({
      title: 'Earnings',
      subtitle: 'Credits collected from bookings at your studio.',
    })}

    <div class="mt-6 flex items-center justify-between gap-3 rounded-full bg-white px-2 py-2 shadow-[var(--shadow-card)] sm:w-max sm:gap-6">
      <button id="prev" class="icon-btn h-9 w-9 border-transparent bg-sand" aria-label="Previous month">
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-6 6 6 6"/></svg>
      </button>
      <p id="month" class="min-w-[9rem] text-center font-medium text-ink"></p>
      <button id="next" class="icon-btn h-9 w-9 border-transparent bg-sand" aria-label="Next month">
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4l6 6-6 6"/></svg>
      </button>
    </div>

    <div id="stats" class="mt-5 grid gap-4 sm:grid-cols-3"></div>

    <section class="mt-5">
      <h2 class="mb-3 font-display text-lg font-semibold">Per-class breakdown</h2>
      <div id="breakdown">${Util.skeleton(4)}</div>
    </section>`;

  Util.$('#prev').addEventListener('click', () => {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
    load();
  });
  Util.$('#next').addEventListener('click', () => {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    load();
  });

  function isCurrentMonth(d) {
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }

  function statCard({ label, value, hint, accent }) {
    return `<div class="card px-6 py-6 ${accent ? '!bg-burgundy text-white' : ''}">
      <p class="text-sm font-medium ${accent ? 'text-white/70' : 'text-muted'}">${Util.escapeHtml(
      label
    )}</p>
      <p class="mt-3 font-display text-[2.25rem] font-semibold leading-none tracking-tight">${value}</p>
      <p class="mt-2 text-xs ${accent ? 'text-white/60' : 'text-muted/75'}">${hint}</p>
    </div>`;
  }

  function deltaHint(current, previous) {
    if (!previous) return current ? 'First tracked month with earnings' : 'No earnings recorded';
    const pct = Math.round(((current - previous) / previous) * 100);
    if (pct === 0) return 'Level with last month';
    return `${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs last month (${previous})`;
  }

  async function load() {
    const range = Util.monthRange(cursor);
    const prevRange = Util.monthRange(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1));

    Util.$('#month').textContent = Util.monthLabel(cursor);
    Util.$('#next').disabled = isCurrentMonth(cursor);
    Util.setHtml(
      '#stats',
      Array.from({ length: 3 })
        .map(() => `<div class="h-32 animate-pulse rounded-[1.75rem] bg-white/80"></div>`)
        .join('')
    );
    Util.setHtml('#breakdown', Util.skeleton(4));

    try {
      const [thisMonth, lastMonth] = await Promise.all([
        Data.listBookings(studio.id, { bookedFrom: range.start, bookedTo: range.end }),
        Data.listBookings(studio.id, { bookedFrom: prevRange.start, bookedTo: prevRange.end }),
      ]);

      const active = thisMonth.filter(Util.isActiveBooking);
      const total = active.reduce((sum, b) => sum + Util.num(b.credits_used), 0);
      const prevTotal = lastMonth
        .filter(Util.isActiveBooking)
        .reduce((sum, b) => sum + Util.num(b.credits_used), 0);
      const cancelled = thisMonth.length - active.length;
      const avg = active.length ? Math.round((total / active.length) * 10) / 10 : 0;

      Util.setHtml(
        '#stats',
        [
          statCard({
            label: 'Credits earned',
            value: total,
            hint: deltaHint(total, prevTotal),
            accent: true,
          }),
          statCard({
            label: 'Paid bookings',
            value: active.length,
            hint: cancelled
              ? `${cancelled} cancelled booking${cancelled === 1 ? '' : 's'} excluded`
              : 'No cancellations this month',
          }),
          statCard({
            label: 'Average per booking',
            value: avg,
            hint: 'Credits per paid booking',
          }),
        ].join('')
      );

      /* ---- group by class ---- */
      const byClass = new Map();
      for (const b of active) {
        const cls = b.class_sessions?.classes;
        const key = cls?.id || 'unknown';
        const entry = byClass.get(key) || { name: cls?.name || 'Unknown class', credits: 0, count: 0 };
        entry.credits += Util.num(b.credits_used);
        entry.count += 1;
        byClass.set(key, entry);
      }

      const rows = [...byClass.values()].sort((a, b) => b.credits - a.credits);

      if (!rows.length) {
        Util.setHtml(
          '#breakdown',
          Util.emptyState(
            'Nothing earned this month',
            'Credits appear here once members book and pay for a session.'
          )
        );
        return;
      }

      const max = Math.max(...rows.map((r) => r.credits), 1);
      Util.setHtml(
        '#breakdown',
        `<div class="card card-pad">
          ${rows
            .map(
              (r, i) => `<div class="${i ? 'border-t border-ink/[0.06]' : ''} py-4 first:pt-0 last:pb-0">
                <div class="flex items-baseline justify-between gap-4">
                  <p class="truncate font-medium text-ink">${Util.escapeHtml(r.name)}</p>
                  <p class="shrink-0 tabular-nums">
                    <span class="font-display text-lg font-semibold text-ink">${r.credits}</span>
                    <span class="text-xs text-muted/75"> credits</span>
                  </p>
                </div>
                <div class="mt-2 flex items-center gap-3">
                  <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                    <div class="h-full rounded-full bg-burgundy" style="width:${Math.round(
                      (r.credits / max) * 100
                    )}%"></div>
                  </div>
                  <span class="shrink-0 text-xs text-muted">${r.count} booking${
                r.count === 1 ? '' : 's'
              }</span>
                </div>
              </div>`
            )
            .join('')}
        </div>
        <p class="mt-3 text-xs text-muted/70">Counted by booking date, excluding cancelled bookings.</p>`
      );
    } catch (err) {
      Util.setHtml('#stats', Util.errorState(err.message));
      Util.setHtml('#breakdown', '');
    }
  }

  load();
})();
