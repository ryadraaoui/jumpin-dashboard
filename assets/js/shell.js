/* Shared chrome: a fixed icon rail on the left and a topbar above the content.
   Same API as before — Shell.mount(activeKey, { studio, user }) and
   Shell.pageHeader({ title, subtitle, action }) — so page scripts are unchanged. */
window.Shell = (function () {
  const ICON = {
    dashboard:
      '<rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/>',
    calendar:
      '<rect x="3.5" y="5" width="17" height="15" rx="3.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/>',
    classes: '<path d="M12 3.5 21 8l-9 4.5L3 8z"/><path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5"/>',
    sessions: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    bookings:
      '<circle cx="9" cy="9" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5"/><path d="M16 6.2a3.5 3.5 0 0 1 0 6.6M18.5 20c0-2.2-.9-4.2-2.4-5.6"/>',
    earnings:
      '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.5-1.2-2.6-1.2-1.6 0-2.6.8-2.6 1.9 0 2.6 5.3 1.4 5.3 4.1 0 1.2-1.1 2-2.8 2-1.2 0-2.2-.4-2.8-1.2M12 6.4v11.2"/>',
    settings:
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.7-1.3-1.8-3.1-2 .8a7.6 7.6 0 0 0-2.6-1.5L14.4 3H9.6l-.3 2.4c-1 .3-1.8.8-2.6 1.5l-2-.8-1.8 3.1 1.7 1.3a7.7 7.7 0 0 0 0 3l-1.7 1.3 1.8 3.1 2-.8c.8.7 1.6 1.2 2.6 1.5l.3 2.4h4.8l.3-2.4c1-.3 1.8-.8 2.6-1.5l2 .8 1.8-3.1z"/>',
    signout: '<path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M19 12H9m10 0-3-3m3 3-3 3"/>',
  };

  const NAV = [
    { key: 'dashboard', label: 'Home', href: 'dashboard.html', icon: ICON.dashboard },
    { key: 'calendar', label: 'Calendar', href: 'calendar.html', icon: ICON.calendar },
    { key: 'classes', label: 'Classes', href: 'classes.html', icon: ICON.classes },
    { key: 'sessions', label: 'Sessions', href: 'sessions.html', icon: ICON.sessions },
    { key: 'bookings', label: 'Bookings', href: 'bookings.html', icon: ICON.bookings },
    { key: 'earnings', label: 'Earnings', href: 'earnings.html', icon: ICON.earnings },
    { key: 'settings', label: 'Paramètres', href: 'settings.html', icon: ICON.settings },
  ];

  function svg(path, size = 20) {
    return `<svg class="h-5 w-5" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }

  function initials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }

  function mount(active, { studio, user }) {
    const host = document.getElementById('shell');
    if (!host) return;
    document.body.classList.add('has-rail');

    host.innerHTML = `
      <aside class="rail" aria-label="Sections">
        <a href="dashboard.html" class="rail-logo" aria-label="JumpIn">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 20V9.5L12 4l8 5.5V20" /><path d="M9.5 20v-5.5h5V20" />
          </svg>
        </a>
        ${NAV.map(
          (item) => `<a href="${item.href}" data-label="${Util.escapeHtml(item.label)}"
            ${item.key === active ? 'aria-current="page"' : ''}
            class="rail-btn ${item.key === active ? 'is-active' : ''}">${svg(item.icon)}</a>`
        ).join('')}
        <button id="rail-signout" data-label="Sign out" class="rail-btn mt-auto">${svg(ICON.signout)}</button>
      </aside>

      <header class="topbar">
        <div class="topbar-inner">
          <div class="flex min-w-0 items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-burgundy text-sm font-semibold text-white md:hidden">
              ${Util.escapeHtml(initials(studio.name))}
            </div>
            <div class="min-w-0">
              <p class="truncate font-display text-base font-semibold leading-tight text-ink">${Util.escapeHtml(
                studio.name
              )}</p>
              <p class="truncate text-xs text-muted">${Util.escapeHtml(
                studio.neighborhood || studio.address || 'Studio dashboard'
              )}</p>
            </div>
          </div>

          <div class="relative shrink-0">
            <button id="account-btn" class="flex items-center gap-2 rounded-full border border-ink/10 bg-white py-1.5 pl-3 pr-1.5 text-sm text-muted transition hover:border-ink/25 hover:text-ink">
              <span class="hidden max-w-[9rem] truncate sm:inline">${Util.escapeHtml(
                user.email || 'Account'
              )}</span>
              <span class="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-xs font-semibold text-burgundy">
                ${Util.escapeHtml(initials(user.email || 'A'))}
              </span>
            </button>
            <div id="account-menu" class="absolute right-0 mt-2 hidden w-56 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-xl shadow-ink/10">
              <div class="border-b border-ink/10 px-4 py-3">
                <p class="truncate text-sm font-medium text-ink">${Util.escapeHtml(user.email || '')}</p>
                <p class="mt-0.5 text-xs text-muted">Studio owner</p>
              </div>
              <a href="settings.html" class="block px-4 py-3 text-left text-sm text-ink/75 transition hover:bg-sand">Paramètres du studio</a>
              <button id="signout-btn" class="w-full px-4 py-3 text-left text-sm text-ink/75 transition hover:bg-sand">Sign out</button>
            </div>
          </div>
        </div>

        <nav class="rail-mobile no-scrollbar" aria-label="Sections">
          ${NAV.map(
            (item) =>
              `<a href="${item.href}" class="rail-chip ${
                item.key === active ? 'is-active' : ''
              }">${Util.escapeHtml(item.label)}</a>`
          ).join('')}
        </nav>
      </header>`;

    const btn = document.getElementById('account-btn');
    const menu = document.getElementById('account-menu');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('hidden');
    });
    document.addEventListener('click', () => menu.classList.add('hidden'));
    document.getElementById('signout-btn').addEventListener('click', Auth.signOut);
    document.getElementById('rail-signout').addEventListener('click', Auth.signOut);
  }

  /** Page title block at the top of each view. */
  function pageHeader({ title, subtitle, action }) {
    return `<div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.5rem] sm:leading-[1.1]">${Util.escapeHtml(
          title
        )}</h1>
        ${subtitle ? `<p class="mt-1.5 text-sm text-muted">${Util.escapeHtml(subtitle)}</p>` : ''}
      </div>
      ${action || ''}
    </div>`;
  }

  return { mount, pageHeader };
})();
