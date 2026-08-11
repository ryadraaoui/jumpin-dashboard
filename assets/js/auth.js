/* Session guard + studio resolution.
   Every protected page calls Auth.requireStudio(); it returns the signed-in
   user and the studio row where studios.owner_id = user.id. Every subsequent
   query in the app is scoped by that studio id. */
window.Auth = (function () {
  let cache = null;

  async function getUser() {
    const { data, error } = await db.auth.getUser();
    if (error) return null;
    return data.user || null;
  }

  async function fetchStudio(userId) {
    const { data, error } = await db
      .from('studios')
      .select('id, name, description, address, neighborhood, phone, rating, is_active, created_at')
      .eq('owner_id', userId)
      .order('created_at', { ascending: true })
      .limit(1);
    if (error) throw error;
    return (data && data[0]) || null;
  }

  function redirectToLogin() {
    const here = location.pathname.split('/').pop() || 'dashboard.html';
    location.replace(`index.html?next=${encodeURIComponent(here)}`);
  }

  function redirectToOnboarding() {
    location.replace('onboarding.html');
  }

  /**
   * Guards a page that needs a signed-in user but not a studio (onboarding).
   * Resolves with the user, or halts the page by redirecting to login.
   */
  async function requireUser() {
    const user = await getUser();
    if (!user) {
      redirectToLogin();
      return new Promise(() => {}); // never resolves; page stops here
    }
    return user;
  }

  /**
   * Guards a page. Resolves with { user, studio } or halts the page by
   * redirecting — to login when signed out, to onboarding when the account
   * has no studio yet.
   */
  async function requireStudio() {
    if (cache) return cache;

    const user = await getUser();
    if (!user) {
      redirectToLogin();
      return new Promise(() => {}); // never resolves; page stops here
    }

    let studio;
    try {
      studio = await fetchStudio(user.id);
    } catch (err) {
      document.body.innerHTML = `<div class="min-h-screen flex items-center justify-center px-6">
        <div class="max-w-md">${Util.errorState(err.message || 'Could not reach Supabase.')}</div>
      </div>`;
      return new Promise(() => {});
    }

    if (!studio) {
      redirectToOnboarding();
      return new Promise(() => {});
    }

    cache = { user, studio };
    return cache;
  }

  async function signOut() {
    await db.auth.signOut();
    cache = null;
    location.replace('index.html');
  }

  return { requireStudio, requireUser, getUser, fetchStudio, signOut };
})();
