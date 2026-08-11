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
    <div id="stats" class="mt-6 grid gap-4 sm:grid-cols-3">${statSkeletons()}</div>
    <div class="mt-8 grid gap-6 lg:grid-cols-5">
      <section class="lg:col-span-3">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="font-display text-lg font-semibold">Upcoming classes</h2>
          <a href="sessions.html" class="text-sm font-medium text-burgundy hover:underline">All sessions</a>
        </div>
        <div id="upcoming">${Util.skeleton(4)}</div>
      </section>
      <section class="lg:col-span-2">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="font-display text-lg font-semibold">Latest bookings</h2>
          <a href="bookings.html" class="text-sm font-medium text-burgundy hover:underline">All bookings</a>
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
      .map(() => `<div class="h-28 animate-pulse rounded-2xl border border-ink/5 bg-white/70"></div>`)
      .join('');
  }

  function statCard({ label, value, hint, icon }) {
    return `<div class="rounded-2xl border border-ink/10 bg-cream px-5 py-5">
      <div class="flex items-start justify-between">
        <p class="text-sm font-medium text-ink/55">${Util.escapeHtml(label)}</p>
        <span class="text-burgundy/70">${icon}</span>
      </div>
      <p class="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">${value}</p>
      <p class="mt-1 text-xs text-ink/45">${Util.escapeHtml(hint)}</p>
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
            return `<div class="mb-3 rounded-2xl border border-ink/10 bg-cream px-5 py-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-ink">${Util.escapeHtml(
                    s.classes?.name || 'Class'
                  )}</p>
                  <p class="mt-0.5 text-sm text-ink/55">${Util.fmtDate(
                    s.starts_at
                  )} · ${Util.fmtTime(s.starts_at)}</p>
                </div>
                <span class="shrink-0 rounded-full bg-sand px-2.5 py-1 text-xs text-ink/55">${Util.escapeHtml(
                  Util.relative(s.starts_at)
                )}</span>
              </div>
              <div class="mt-3 flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                  <div class="h-full rounded-full bg-burgundy" style="width:${pct}%"></div>
                </div>
                <p class="shrink-0 text-xs text-ink/55"><span class="font-medium text-ink">${booked}</span>/${cap} booked · ${free} free</p>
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
            (b) => `<div class="mb-3 rounded-2xl border border-ink/10 bg-cream px-5 py-4">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-ink">${Util.escapeHtml(
                    b.users?.full_name || 'Member'
                  )}</p>
                  <p class="mt-0.5 truncate text-sm text-ink/55">${Util.escapeHtml(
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
