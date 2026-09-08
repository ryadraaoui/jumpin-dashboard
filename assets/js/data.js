/* Studio-scoped data access.
   Every read here is filtered by the owner's studio id — sessions and bookings
   have no studio_id column of their own, so they are reached through
   class_sessions -> classes.studio_id using PostgREST inner embeds. */
window.Data = (function () {
  const CLASS_FIELDS =
    'id, studio_id, name, discipline, difficulty_level, description, duration_minutes, max_capacity, credits_required, is_active';

  function unwrap({ data, error }) {
    if (error) throw new Error(error.message || 'Request failed');
    return data || [];
  }

  /* The client attaches the signed-in user's access token to every request on
     its own — but when a write is refused it is worth proving the token was
     there, so writes log the active user id first and refuse to fire without
     one (a request sent as plain anon fails RLS in a way that looks identical
     to a bad policy). */
  async function requireUserId(label) {
    const { data, error } = await db.auth.getUser();
    if (error) console.log('auth.getUser error:', error);
    const id = data?.user?.id || null;
    console.log('current user:', id, label ? `(${label})` : '');
    if (!id) throw new Error('No active Supabase session — sign in again, then retry.');
    return id;
  }

  /* ---------- studio setup ---------- */

  const STUDIO_FIELDS =
    'id, owner_id, name, description, address, neighborhood, phone, disciplines, gender_restriction, cover_image_url, rating, is_active, created_at';

  /** Creates the owner's studio during onboarding.
      Throws the raw Supabase error (code / details / hint / message intact)
      so the caller can log and show exactly what came back. */
  async function createStudio(userId, payload) {
    const { data, error } = await db
      .from('studios')
      .insert({ ...payload, owner_id: userId })
      .select(STUDIO_FIELDS)
      .single();
    if (error) throw error;
    return data;
  }

  /* Profile columns the onboarding can fill if they have been added to
     studios. They mirror the user app's own onboarding (users.objectif /
     vibe / planning) and are absent on a stock schema, so the app asks once
     and only sends what the table can actually hold. */
  const OPTIONAL_STUDIO_COLUMNS = [
    'objectif', 'vibe', 'planning',
    // Location. `lat`/`lng` are the columns the iOS app decodes
    // (DBStudio.lat/lng); the others are extra address detail.
    'lat', 'lng', 'city', 'country', 'formatted_address',
  ];
  let studioExtras = null;

  async function detectStudioColumns() {
    if (studioExtras) return studioExtras;
    const checks = await Promise.all(
      OPTIONAL_STUDIO_COLUMNS.map(async (col) => {
        const { error } = await db.from('studios').select(col).limit(1);
        return error ? null : col;
      })
    );
    studioExtras = checks.filter(Boolean);
    return studioExtras;
  }

  /** The owner's full studio row — Auth only carries the fields the shell needs. */
  async function getStudio(studioId) {
    const { data, error } = await db
      .from('studios')
      .select(STUDIO_FIELDS)
      .eq('id', studioId)
      .single();
    if (error) throw error;
    return data;
  }

  /** Saves studio settings. Scoped by owner_id as well as id, alongside RLS. */
  async function updateStudio(studioId, ownerId, payload) {
    await requireUserId('studios update');
    const { data, error } = await db
      .from('studios')
      .update(payload)
      .eq('id', studioId)
      .eq('owner_id', ownerId) // defence in depth alongside RLS
      .select(STUDIO_FIELDS)
      .single();
    if (error) {
      console.log('studios update error:', error);
      throw error;
    }
    return data;
  }

  /**
   * Uploads a cover image to the `studio-images` bucket under the owner's id
   * and returns its public URL. The bucket must exist and be public.
   */
  async function uploadStudioCover(userId, file) {
    const ext = String(file.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${userId}/cover-${Date.now()}.${ext || 'jpg'}`;
    const { error } = await db.storage
      .from('studio-images')
      .upload(path, file, { cacheControl: '3600', upsert: true, contentType: file.type || undefined });
    if (error) throw error; // raw StorageError, same reasoning as createStudio
    const { data } = db.storage.from('studio-images').getPublicUrl(path);
    return data.publicUrl;
  }

  /* ---------- classes ---------- */

  async function listClasses(studioId, { activeOnly = false } = {}) {
    let q = db.from('classes').select(CLASS_FIELDS).eq('studio_id', studioId).order('name');
    if (activeOnly) q = q.eq('is_active', true);
    return unwrap(await q);
  }

  async function createClass(studioId, payload) {
    const { data, error } = await db
      .from('classes')
      .insert({ ...payload, studio_id: studioId })
      .select(CLASS_FIELDS)
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  async function updateClass(studioId, id, payload) {
    const { data, error } = await db
      .from('classes')
      .update(payload)
      .eq('id', id)
      .eq('studio_id', studioId) // defence in depth alongside RLS
      .select(CLASS_FIELDS)
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  /* ---------- sessions ---------- */

  const SESSION_BASE = 'id, class_id, starts_at, is_cancelled';
  const SESSION_EMBED =
    'classes!inner(id, name, studio_id, discipline, max_capacity, credits_required, duration_minutes)';

  /* Columns the calendar can use if they have been added to class_sessions.
     They are absent on a stock schema, so the app asks once and adapts rather
     than sending an insert that Postgres would reject. */
  const OPTIONAL_SESSION_COLUMNS = ['instructor_name', 'image_url', 'available_slots'];
  let sessionExtras = null;

  async function detectSessionColumns() {
    if (sessionExtras) return sessionExtras;
    const checks = await Promise.all(
      OPTIONAL_SESSION_COLUMNS.map(async (col) => {
        const { error } = await db.from('class_sessions').select(col).limit(1);
        return error ? null : col;
      })
    );
    sessionExtras = checks.filter(Boolean);
    return sessionExtras;
  }

  function sessionSelect() {
    return [SESSION_BASE, ...(sessionExtras || []), SESSION_EMBED].join(', ');
  }

  /**
   * Sessions for the studio. `from` / `to` are Date objects (inclusive start,
   * exclusive end); omit either to leave that side open.
   */
  async function listSessions(studioId, { from, to, ascending = true, limit } = {}) {
    let q = db
      .from('class_sessions')
      .select(sessionSelect())
      .eq('classes.studio_id', studioId)
      .order('starts_at', { ascending });
    if (from) q = q.gte('starts_at', from.toISOString());
    if (to) q = q.lt('starts_at', to.toISOString());
    if (limit) q = q.limit(limit);
    return unwrap(await q);
  }

  async function createSession(payload) {
    await requireUserId('class_sessions insert');
    console.log('class_sessions INSERT body:', JSON.stringify(payload));
    const { data, error } = await db
      .from('class_sessions')
      .insert(payload)
      .select(sessionSelect())
      .single();
    if (error) {
      console.log('class_sessions insert error:', error);
      throw error;
    }
    return data;
  }

  async function updateSession(id, payload) {
    await requireUserId('class_sessions update');
    console.log('class_sessions UPDATE body:', id, JSON.stringify(payload));
    const { data, error } = await db
      .from('class_sessions')
      .update(payload)
      .eq('id', id)
      .select(sessionSelect())
      .single();
    if (error) {
      console.log('class_sessions update error:', error);
      throw error;
    }
    return data;
  }

  /** Inserts several sessions in one request — used by the calendar's
      recurrence option so a series costs one round trip, and either all rows
      land or none do. */
  async function createSessions(payloads) {
    if (!payloads.length) return [];
    await requireUserId('class_sessions bulk insert');
    console.log('class_sessions BULK INSERT:', payloads.length, 'rows, first:', JSON.stringify(payloads[0]));
    const { data, error } = await db
      .from('class_sessions')
      .insert(payloads)
      .select(sessionSelect());
    if (error) {
      console.log('class_sessions bulk insert error:', error);
      throw error;
    }
    return data || [];
  }

  /** Applies the same change to several sessions in one request. */
  async function updateSessions(ids, payload) {
    if (!ids.length) return [];
    await requireUserId('class_sessions bulk update');
    console.log('class_sessions BULK UPDATE:', ids.length, 'rows,', JSON.stringify(payload));
    const { data, error } = await db
      .from('class_sessions')
      .update(payload)
      .in('id', ids)
      .select(sessionSelect());
    if (error) {
      console.log('class_sessions bulk update error:', error);
      throw error;
    }
    return data || [];
  }

  /** Removes a session outright. Bookings attached to it may block this with a
      foreign-key error — the caller surfaces that. */
  async function deleteSession(id) {
    const { error } = await db.from('class_sessions').delete().eq('id', id);
    if (error) throw error;
  }

  /** Uploads a session image to the `class-images` bucket, returns its public URL.
      Storage has its own policies on storage.objects — a refusal here comes back
      as `AccessDenied`, which no PostgREST table write ever returns. */
  async function uploadClassImage(studioId, file) {
    await requireUserId('class-images upload');
    const ext = String(file.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${studioId}/session-${Date.now()}.${ext || 'jpg'}`;
    const { error } = await db.storage
      .from('class-images')
      .upload(path, file, { cacheControl: '3600', upsert: true, contentType: file.type || undefined });
    if (error) {
      console.log('class-images storage upload error:', error);
      throw error;
    }
    const { data } = db.storage.from('class-images').getPublicUrl(path);
    return data.publicUrl;
  }

  /* ---------- bookings ---------- */

  const BOOKING_SELECT =
    'id, user_id, class_session_id, status, credits_used, booked_at, cancelled_at, ' +
    'users(id, full_name, avatar_url), ' +
    'class_sessions!inner(id, starts_at, is_cancelled, classes!inner(id, name, studio_id))';

  /** All bookings at this studio, newest first. Filter by booking date range. */
  async function listBookings(studioId, { bookedFrom, bookedTo, limit } = {}) {
    let q = db
      .from('bookings')
      .select(BOOKING_SELECT)
      .eq('class_sessions.classes.studio_id', studioId)
      .order('booked_at', { ascending: false });
    if (bookedFrom) q = q.gte('booked_at', bookedFrom.toISOString());
    if (bookedTo) q = q.lt('booked_at', bookedTo.toISOString());
    if (limit) q = q.limit(limit);
    return unwrap(await q);
  }

  /** Bookings attached to a specific set of session ids (used for spot counts). */
  async function bookingsForSessions(sessionIds) {
    if (!sessionIds.length) return [];
    return unwrap(
      await db
        .from('bookings')
        .select('id, class_session_id, status, credits_used, cancelled_at')
        .in('class_session_id', sessionIds)
    );
  }

  /** { [sessionId]: activeBookingCount } */
  function countBySession(bookings) {
    const counts = {};
    for (const b of bookings) {
      if (!Util.isActiveBooking(b)) continue;
      counts[b.class_session_id] = (counts[b.class_session_id] || 0) + 1;
    }
    return counts;
  }

  return {
    createStudio, getStudio, updateStudio, uploadStudioCover, detectStudioColumns,
    listClasses, createClass, updateClass,
    listSessions, createSession, createSessions, updateSession, updateSessions, deleteSession,
    detectSessionColumns, uploadClassImage,
    listBookings, bookingsForSessions, countBySession,
  };
})();
