/* Classes: list, create, edit, archive. */
(async function () {
  const { user, studio } = await Auth.requireStudio();
  Shell.mount('classes', { studio, user });

  const view = Util.$('#view');
  const DISCIPLINES = ['Yoga', 'Pilates', 'Boxe', 'Cycling', 'Dance', 'Wellness', 'HIIT'];
  const DIFFICULTY_LEVELS = ['Débutant', 'Intermédiaire', 'Avancé'];
  let classes = [];
  let filter = 'all'; // all | active | archived

  view.innerHTML = `
    ${Shell.pageHeader({
      title: 'Classes',
      subtitle: 'The class types your studio offers.',
      action: `<button id="add-class" class="btn-primary">
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>
          New class
        </button>`,
    })}
    <div class="mt-5 segment sm:w-max">
      ${['all', 'active', 'archived']
        .map(
          (key) =>
            `<button data-filter="${key}" class="segment-item flex-1 capitalize sm:flex-none">${key}</button>`
        )
        .join('')}
    </div>
    <div id="list" class="mt-5">${Util.skeleton(4)}</div>`;

  Util.$('#add-class').addEventListener('click', () => openForm(null));
  Util.$$('[data-filter]').forEach((btn) =>
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      paintFilter();
      render();
    })
  );

  function paintFilter() {
    Util.$$('[data-filter]').forEach((btn) => {
      const on = btn.dataset.filter === filter;
      btn.className = `segment-item flex-1 capitalize sm:flex-none ${on ? 'is-active' : ''}`;
    });
  }

  function card(c) {
    const meta = [
      c.duration_minutes ? `${c.duration_minutes} min` : null,
      c.max_capacity ? `${c.max_capacity} spots` : null,
      c.credits_required != null ? `${c.credits_required} credits` : null,
    ].filter(Boolean);

    return `<article class="card px-5 py-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h3 class="truncate font-medium text-ink">${Util.escapeHtml(c.name || 'Untitled class')}</h3>
            ${
              c.is_active
                ? ''
                : '<span class="shrink-0 rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-600">Archived</span>'
            }
          </div>
          ${
            c.description
              ? `<p class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">${Util.escapeHtml(
                  c.description
                )}</p>`
              : ''
          }
          <div class="mt-3 flex flex-wrap gap-1.5">
            ${
              c.difficulty_level
                ? `<span class="pill">${Util.escapeHtml(c.difficulty_level)}</span>`
                : ''
            }
            ${meta
              .map(
                (m) =>
                  `<span class="rounded-full bg-sand px-2.5 py-1 text-xs text-muted">${Util.escapeHtml(
                    m
                  )}</span>`
              )
              .join('')}
          </div>
        </div>
        <button data-edit="${c.id}" class="shrink-0 btn-soft">Edit</button>
      </div>
    </article>`;
  }

  function render() {
    const shown = classes.filter((c) =>
      filter === 'all' ? true : filter === 'active' ? c.is_active : !c.is_active
    );

    if (!shown.length) {
      Util.setHtml(
        '#list',
        Util.emptyState(
          classes.length ? `No ${filter} classes` : 'No classes yet',
          classes.length ? 'Try a different filter.' : 'Create your first class to start scheduling sessions.'
        )
      );
      return;
    }

    Util.setHtml('#list', `<div class="grid gap-3 sm:grid-cols-2">${shown.map(card).join('')}</div>`);
    Util.$$('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () =>
        openForm(classes.find((c) => c.id === btn.dataset.edit))
      )
    );
  }

  function openForm(existing) {
    const isEdit = !!existing;
    const c = existing || {};

    Util.openModal({
      title: isEdit ? 'Edit class' : 'New class',
      subtitle: isEdit ? c.name : 'Add a class type your studio offers.',
      body: `
        <form id="class-form" class="space-y-4" novalidate>
          <div>
            <label class="label" for="f-name">Class name</label>
            <input class="field" id="f-name" name="name" required maxlength="120"
                   placeholder="Vinyasa Flow" value="${Util.escapeHtml(c.name || '')}" />
          </div>
          <div>
            <label class="label" for="f-desc">Description</label>
            <textarea class="field" id="f-desc" name="description" rows="3"
                      placeholder="What should members expect?">${Util.escapeHtml(
                        c.description || ''
                      )}</textarea>
          </div>
          <div>
            <label class="label" for="f-discipline">Discipline</label>
            <select class="field" id="f-discipline" name="discipline" required>
              <option value="" disabled ${c.discipline ? '' : 'selected'}>Select a discipline</option>
              ${DISCIPLINES.map(
                (d) =>
                  `<option value="${Util.escapeHtml(d)}" ${
                    c.discipline === d ? 'selected' : ''
                  }>${Util.escapeHtml(d)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label class="label" for="f-difficulty">Difficulty level</label>
            <select class="field" id="f-difficulty" name="difficulty_level">
              <option value="" ${c.difficulty_level ? '' : 'selected'}>Non précisé</option>
              ${DIFFICULTY_LEVELS.map(
                (level) =>
                  `<option value="${Util.escapeHtml(level)}" ${
                    c.difficulty_level === level ? 'selected' : ''
                  }>${Util.escapeHtml(level)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label class="label" for="f-duration">Duration (min)</label>
              <input class="field" id="f-duration" name="duration_minutes" type="number" min="5" max="600" step="5"
                     placeholder="60" value="${c.duration_minutes ?? ''}" />
            </div>
            <div>
              <label class="label" for="f-capacity">Capacity</label>
              <input class="field" id="f-capacity" name="max_capacity" type="number" min="1" max="500"
                     placeholder="12" value="${c.max_capacity ?? ''}" />
            </div>
            <div class="col-span-2 sm:col-span-1">
              <label class="label" for="f-credits">Credits</label>
              <input class="field" id="f-credits" name="credits_required" type="number" min="0" max="999"
                     placeholder="1" value="${c.credits_required ?? ''}" />
            </div>
          </div>
          <label class="flex items-start gap-3 rounded-2xl border border-ink/[0.07] bg-sand px-4 py-3">
            <input type="checkbox" id="f-active" class="mt-0.5 h-4 w-4 accent-[#50212B]" ${
              c.is_active === false ? '' : 'checked'
            } />
            <span>
              <span class="block text-sm font-medium text-ink">Active</span>
              <span class="block text-xs text-muted">Archived classes stay in your records but can't be scheduled.</span>
            </span>
          </label>
          <p id="form-error" class="hidden rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"></p>
        </form>`,
      footer: `<div class="flex justify-end gap-2">
          <button type="button" data-modal-close class="btn-ghost">Cancel</button>
          <button type="submit" form="class-form" id="save" class="btn-primary">${
            isEdit ? 'Save changes' : 'Create class'
          }</button>
        </div>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#class-form');
        const errEl = root.querySelector('#form-error');
        const saveBtn = root.querySelector('#save');

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errEl.classList.add('hidden');

          const name = form.name.value.trim();
          if (!name) {
            errEl.textContent = 'Give the class a name.';
            errEl.classList.remove('hidden');
            return;
          }

          const discipline = form.discipline.value;
          if (!discipline) {
            errEl.textContent = 'Choose a discipline.';
            errEl.classList.remove('hidden');
            return;
          }

          const payload = {
            name,
            discipline,
            difficulty_level: form.difficulty_level.value || null,
            description: form.description.value.trim() || null,
            duration_minutes: form.duration_minutes.value ? Number(form.duration_minutes.value) : null,
            max_capacity: form.max_capacity.value ? Number(form.max_capacity.value) : null,
            credits_required: form.credits_required.value ? Number(form.credits_required.value) : null,
            is_active: root.querySelector('#f-active').checked,
          };

          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving…';
          try {
            if (isEdit) {
              const updated = await Data.updateClass(studio.id, c.id, payload);
              classes = classes.map((x) => (x.id === updated.id ? updated : x));
              Util.toast('Class updated');
            } else {
              const created = await Data.createClass(studio.id, payload);
              classes = [...classes, created].sort((a, b) =>
                String(a.name).localeCompare(String(b.name))
              );
              Util.toast('Class created');
            }
            render();
            close();
          } catch (err) {
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? 'Save changes' : 'Create class';
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
          }
        });
      },
    });
  }

  paintFilter();
  try {
    classes = await Data.listClasses(studio.id);
    render();
  } catch (err) {
    Util.setHtml('#list', Util.errorState(err.message));
  }
})();
