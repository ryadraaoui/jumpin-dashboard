/* Dashboard home: this week's bookings, upcoming sessions, open spots. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('dashboard', { studio, user });

  const view = Util.$('#view');
  const week = Util.weekRange();

  view.innerHTML = `
    ${Shell.pageHeader({
      title: greeting(),
      subtitle: `Here's how ${studio.name} is doing this week.`,
    })}
    <div id="stats" class="mt-7 grid gap-4 sm:grid-cols-3">${statSkeletons()}</div>

    <div class="mt-5 grid gap-5 lg:grid-cols-5">
      <section class="card card-pad lg:col-span-3">
        <div class="card-head">
          <div>
            <p class="card-title">Upcoming classes</p>
            <p class="card-sub">The next sessions members can book.</p>
          </div>
          <div class="flex gap-2">
            <a href="calendar.html" class="icon-btn" aria-label="Open the calendar">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/></svg>
            </a>
            <a href="sessions.html" class="icon-btn is-dark" aria-label="All sessions">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
            </a>
          </div>
        </div>
        <div id="upcoming">${Util.skeleton(4)}</div>
      </section>

      <section class="card card-pad lg:col-span-2">
        <div class="card-head">
          <div>
            <p class="card-title">Latest bookings</p>
            <p class="card-sub">Who signed up most recently.</p>
          </div>
          <a href="bookings.html" class="icon-btn is-dark" aria-label="All bookings">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
          </a>
        </div>
        <div id="recent">${Util.skeleton(4)}</div>
      </section>
    </div>`;

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  function statSkeletons() {
    return Array.from({ length: 3 })
      .map(() => `<div class="h-32 animate-pulse rounded-[1.75rem] bg-white/80"></div>`)
      .join('');
  }

  function statCard({ label, value, hint, icon }) {
    return `<div class="card px-6 py-6">
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium text-muted">${Util.escapeHtml(label)}</p>
        <span class="flex h-9 w-9 items-center justify-center rounded-2xl bg-sand text-burgundy">${icon}</span>
      </div>
      <p class="mt-4 font-display text-[2.25rem] font-semibold leading-none tracking-tight text-ink">${value}</p>
      <p class="mt-2 text-xs text-muted/75">${Util.escapeHtml(hint)}</p>
    </div>`;
  }

  const ICONS = {
    bookings: `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>`,
    classes: `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    spots: `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M18 8.5h4M20 6.5v4"/></svg>`,
  };

  try {
    const now = new Date();
    const [weekBookings, upcomingSessions, recentBookings] = await Promise.all([
      Data.listBookings(studio.id, { bookedFrom: week.start, bookedTo: week.end }),
      Data.listSessions(studio.id, { from: now, ascending: true, limit: 100 }),
      Data.listBookings(studio.id, { limit: 6 }),
    ]);

    const live = upcomingSessions.filter((s) => !s.is_cancelled);
    const counts = Data.countBySession(await Data.bookingsForSessions(live.map((s) => s.id)));

    const bookedThisWeek = weekBookings.filter(Util.isActiveBooking).length;
    const openSpots = live.reduce((sum, s) => {
      const cap = Util.num(s.classes?.max_capacity);
      return sum + Math.max(0, cap - (counts[s.id] || 0));
    }, 0);

    Util.setHtml(
      '#stats',
      [
        statCard({
          label: 'Bookings this week',
          value: bookedThisWeek,
          hint: `${Util.fmtShortDate(week.start)} – ${Util.fmtShortDate(
            new Date(week.end.getTime() - 1)
          )}`,
          icon: ICONS.bookings,
        }),
        statCard({
          label: 'Upcoming classes',
          value: live.length,
          hint: live.length ? `Next ${Util.relative(live[0].starts_at)}` : 'Nothing scheduled yet',
          icon: ICONS.classes,
        }),
        statCard({
          label: 'Available spots',
          value: openSpots,
          hint: 'Across all upcoming sessions',
          icon: ICONS.spots,
        }),
      ].join('')
    );

    /* ---- upcoming list ---- */
    if (!live.length) {
      Util.setHtml(
        '#upcoming',
        Util.emptyState('No upcoming sessions', 'Schedule one from the Sessions page.')
      );
    } else {
      Util.setHtml(
        '#upcoming',
        live
          .slice(0, 6)
          .map((s) => {
            const cap = Util.num(s.classes?.max_capacity);
            const booked = counts[s.id] || 0;
            const free = Math.max(0, cap - booked);
            const pct = cap ? Math.min(100, Math.round((booked / cap) * 100)) : 0;
            return `<div class="border-t border-ink/[0.06] py-4 first:border-t-0 first:pt-0 last:pb-0">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-ink">${Util.escapeHtml(
                    s.classes?.name || 'Class'
                  )}</p>
                  <p class="mt-0.5 text-sm text-muted">${Util.fmtDate(
                    s.starts_at
                  )} · ${Util.fmtTime(s.starts_at)}</p>
                </div>
                <span class="shrink-0 rounded-full bg-sand px-2.5 py-1 text-xs text-muted">${Util.escapeHtml(
                  Util.relative(s.starts_at)
                )}</span>
              </div>
              <div class="mt-3 flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                  <div class="h-full rounded-full bg-burgundy" style="width:${pct}%"></div>
                </div>
                <p class="shrink-0 text-xs text-muted"><span class="font-medium text-ink">${booked}</span>/${cap} booked · ${free} free</p>
              </div>
            </div>`;
          })
          .join('')
      );
    }

    /* ---- recent bookings ---- */
    if (!recentBookings.length) {
      Util.setHtml('#recent', Util.emptyState('No bookings yet'));
    } else {
      Util.setHtml(
        '#recent',
        recentBookings
          .map(
            (b) => `<div class="border-t border-ink/[0.06] py-4 first:border-t-0 first:pt-0 last:pb-0">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-ink">${Util.escapeHtml(
                    b.users?.full_name || 'Member'
                  )}</p>
                  <p class="mt-0.5 truncate text-sm text-muted">${Util.escapeHtml(
                    b.class_sessions?.classes?.name || 'Class'
                  )} · ${Util.fmtShortDate(b.class_sessions?.starts_at)}</p>
                </div>
                ${Util.statusBadge(b.status)}
              </div>
            </div>`
          )
          .join('')
      );
    }
  } catch (err) {
    Util.setHtml('#stats', Util.errorState(err.message));
    Util.setHtml('#upcoming', '');
    Util.setHtml('#recent', '');
  }
})();
