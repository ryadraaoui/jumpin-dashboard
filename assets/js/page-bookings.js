/* Bookings: everyone who booked at this studio. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('bookings', { studio, user });

  const view = Util.$('#view');
  let bookings = [];
  let search = '';
  let status = 'all';
  let when = 'all'; // all | upcoming | past

  view.innerHTML = `
    ${Shell.pageHeader({ title: 'Bookings', subtitle: 'Members who booked at your studio.' })}

    <div class="mt-5 grid gap-3 sm:grid-cols-[1fr,auto,auto]">
      <div class="relative">
        <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L17 17"/></svg>
        <input id="search" class="field pl-10" type="search" placeholder="Search member or class…" />
      </div>
      <select id="status" class="field sm:w-44"><option value="all">All statuses</option></select>
      <select id="when" class="field sm:w-44">
        <option value="all">All dates</option>
        <option value="upcoming">Upcoming classes</option>
        <option value="past">Past classes</option>
      </select>
    </div>

    <p id="summary" class="mt-4 text-sm text-ink/50"></p>
    <div id="list" class="mt-2">${Util.skeleton(6)}</div>`;

  Util.$('#search').addEventListener('input', (e) => {
    search = e.target.value.trim().toLowerCase();
    render();
  });
  Util.$('#status').addEventListener('change', (e) => {
    status = e.target.value;
    render();
  });
  Util.$('#when').addEventListener('change', (e) => {
    when = e.target.value;
    render();
  });

  function matches(b) {
    if (status !== 'all' && String(b.status || '').toLowerCase() !== status) return false;

    if (when !== 'all') {
      const t = new Date(b.class_sessions?.starts_at).getTime();
      if (isNaN(t)) return false;
      if (when === 'upcoming' && t < Date.now()) return false;
      if (when === 'past' && t >= Date.now()) return false;
    }

    if (search) {
      const haystack = [
        b.users?.full_name,
        b.class_sessions?.classes?.name,
        b.status,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  }

  function avatar(b) {
    const name = b.users?.full_name || 'Member';
    const url = b.users?.avatar_url;
    if (url) {
      return `<img src="${Util.escapeHtml(url)}" alt="" class="h-9 w-9 shrink-0 rounded-full object-cover" loading="lazy" />`;
    }
    const letters = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return `<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-burgundy/10 text-xs font-semibold text-burgundy">${Util.escapeHtml(
      letters
    )}</span>`;
  }

  function desktopRow(b) {
    return `<tr class="border-t border-ink/[0.07]">
      <td class="py-3.5 pr-4">
        <div class="flex items-center gap-3">
          ${avatar(b)}
          <span class="font-medium text-ink">${Util.escapeHtml(b.users?.full_name || 'Member')}</span>
        </div>
      </td>
      <td class="py-3.5 pr-4 text-ink/70">${Util.escapeHtml(
        b.class_sessions?.classes?.name || '—'
      )}</td>
      <td class="py-3.5 pr-4 text-ink/70">
        ${Util.fmtDate(b.class_sessions?.starts_at)}
        <span class="block text-xs text-ink/45">${Util.fmtTime(b.class_sessions?.starts_at)}</span>
      </td>
      <td class="py-3.5 pr-4">${Util.statusBadge(b.status)}</td>
      <td class="py-3.5 pr-4 text-right tabular-nums text-ink/70">${
        b.credits_used == null ? '—' : b.credits_used
      }</td>
      <td class="py-3.5 text-right text-xs text-ink/45">${Util.fmtShortDate(b.booked_at)}</td>
    </tr>`;
  }

  function mobileCard(b) {
    return `<article class="mb-3 rounded-2xl border border-ink/10 bg-cream px-4 py-4">
      <div class="flex items-start justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          ${avatar(b)}
          <div class="min-w-0">
            <p class="truncate font-medium text-ink">${Util.escapeHtml(
              b.users?.full_name || 'Member'
            )}</p>
            <p class="truncate text-sm text-ink/55">${Util.escapeHtml(
              b.class_sessions?.classes?.name || '—'
            )}</p>
          </div>
        </div>
        ${Util.statusBadge(b.status)}
      </div>
      <div class="mt-3 flex items-center justify-between border-t border-ink/[0.07] pt-3 text-xs text-ink/55">
        <span>${Util.fmtDate(b.class_sessions?.starts_at)} · ${Util.fmtTime(
      b.class_sessions?.starts_at
    )}</span>
        <span>${b.credits_used == null ? '—' : `${b.credits_used} credits`}</span>
      </div>
    </article>`;
  }

  function render() {
    const rows = bookings.filter(matches);
    const active = rows.filter(Util.isActiveBooking).length;

    Util.setHtml(
      '#summary',
      `${rows.length} booking${rows.length === 1 ? '' : 's'}${
        rows.length !== active ? ` · ${active} active` : ''
      }`
    );

    if (!rows.length) {
      Util.setHtml(
        '#list',
        Util.emptyState(
          bookings.length ? 'No bookings match those filters' : 'No bookings yet',
          bookings.length ? 'Try widening your search.' : 'Bookings appear here as members reserve spots.'
        )
      );
      return;
    }

    Util.setHtml(
      '#list',
      `<div class="sm:hidden">${rows.map(mobileCard).join('')}</div>
       <div class="hidden overflow-hidden rounded-2xl border border-ink/10 bg-cream sm:block">
         <table class="w-full text-sm">
           <thead>
             <tr class="text-left text-xs uppercase tracking-wide text-ink/45">
               <th class="px-5 pb-2 pt-4 font-medium">Member</th>
               <th class="pb-2 pt-4 pr-4 font-medium">Class</th>
               <th class="pb-2 pt-4 pr-4 font-medium">Session</th>
               <th class="pb-2 pt-4 pr-4 font-medium">Status</th>
               <th class="pb-2 pt-4 pr-4 text-right font-medium">Credits</th>
               <th class="pb-2 pt-4 pr-5 text-right font-medium">Booked</th>
             </tr>
           </thead>
           <tbody class="[&>tr>td:first-child]:pl-5 [&>tr>td:last-child]:pr-5">
             ${rows.map(desktopRow).join('')}
           </tbody>
         </table>
       </div>`
    );
  }

  try {
    bookings = await Data.listBookings(studio.id);

    // Build the status filter from whatever values this studio actually has.
    const seen = [...new Set(bookings.map((b) => String(b.status || '').toLowerCase()).filter(Boolean))].sort();
    const select = Util.$('#status');
    seen.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
      select.appendChild(opt);
    });

    render();
  } catch (err) {
    Util.setHtml('#list', Util.errorState(err.message));
    Util.setHtml('#summary', '');
  }
})();
