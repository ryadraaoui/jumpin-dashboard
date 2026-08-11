/* Renders the shared header + navigation into <div id="shell"> on every
   protected page, so nav markup lives in exactly one place. */
window.Shell = (function () {
  const NAV = [
    { key: 'dashboard', label: 'Home', href: 'dashboard.html' },
    { key: 'calendar', label: 'Calendar', href: 'calendar.html' },
    { key: 'classes', label: 'Classes', href: 'classes.html' },
    { key: 'sessions', label: 'Sessions', href: 'sessions.html' },
    { key: 'bookings', label: 'Bookings', href: 'bookings.html' },
    { key: 'earnings', label: 'Earnings', href: 'earnings.html' },
    { key: 'settings', label: 'Paramètres', href: 'settings.html' },
  ];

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

    host.innerHTML = `
      <header class="sticky top-0 z-30 border-b border-ink/10 bg-sand/90 backdrop-blur">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div class="flex min-w-0 items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-burgundy text-sm font-semibold text-cream">
              ${Util.escapeHtml(initials(studio.name))}
            </div>
            <div class="min-w-0">
              <p class="truncate font-display text-base font-semibold leading-tight text-ink">${Util.escapeHtml(
                studio.name
              )}</p>
              <p class="truncate text-xs text-ink/50">${Util.escapeHtml(
                studio.neighborhood || studio.address || 'Studio dashboard'
              )}</p>
            </div>
          </div>

          <div class="relative shrink-0">
            <button id="account-btn" class="flex items-center gap-2 rounded-full border border-ink/10 bg-cream px-3 py-1.5 text-sm text-ink/70 transition hover:border-ink/20 hover:text-ink">
              <span class="hidden max-w-[9rem] truncate sm:inline">${Util.escapeHtml(
                user.email || 'Account'
              )}</span>
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8l4 4 4-4"/></svg>
            </button>
            <div id="account-menu" class="absolute right-0 mt-2 hidden w-56 overflow-hidden rounded-2xl border border-ink/10 bg-cream shadow-xl shadow-ink/10">
              <div class="border-b border-ink/10 px-4 py-3">
                <p class="truncate text-sm font-medium text-ink">${Util.escapeHtml(
                  user.email || ''
                )}</p>
                <p class="mt-0.5 text-xs text-ink/50">Studio owner</p>
              </div>
              <button id="signout-btn" class="w-full px-4 py-3 text-left text-sm text-ink/75 transition hover:bg-ink/5">Sign out</button>
            </div>
          </div>
        </div>

        <nav class="no-scrollbar mx-auto max-w-6xl overflow-x-auto px-4 sm:px-6">
          <ul class="flex gap-1 pb-1">
            ${NAV.map((item) => {
              const on = item.key === active;
              return `<li>
                <a href="${item.href}"
                   ${on ? 'aria-current="page"' : ''}
                   class="inline-block whitespace-nowrap rounded-t-lg border-b-2 px-3.5 py-2.5 text-sm transition ${
                     on
                       ? 'border-burgundy font-semibold text-burgundy'
                       : 'border-transparent text-ink/55 hover:text-ink'
                   }">${item.label}</a>
              </li>`;
            }).join('')}
          </ul>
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
  }

  /** Page title block used at the top of each view. */
  function pageHeader({ title, subtitle, action }) {
    return `<div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">${Util.escapeHtml(
          title
        )}</h1>
        ${subtitle ? `<p class="mt-1 text-sm text-ink/55">${Util.escapeHtml(subtitle)}</p>` : ''}
      </div>
      ${action || ''}
    </div>`;
  }

  return { mount, pageHeader };
})();
