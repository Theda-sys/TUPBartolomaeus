export const STATUS_TEXT = {
  'note-level': 'Not yet checked against the paper',
  checked: 'Checked against the paper'
};

let loaded = Promise.resolve({});
export const refsReady = () => loaded;
export const usable = (refs, keys) => keys.length > 0 && keys.every(k => refs[k] && !refs[k].blocked);

export async function initRefs() {
  const card = document.getElementById('refcard');
  const body = document.getElementById('refcard-body');
  const state = document.getElementById('refcard-status');
  card?.querySelector('.refcard__close')?.addEventListener('click', () => card.classList.remove('is-on'));

  loaded = fetch('data/references.json', { cache: 'no-cache' })
    .then(r => r.json())
    .catch(() => ({}));
  const refs = await loaded;

  document.querySelectorAll('.ref[data-ref]').forEach(btn => {
    const keys = btn.dataset.ref.trim().split(/\s+/);
    if (!usable(refs, keys)) {
      const claim = btn.closest('[data-claim]') || btn;
      claim.hidden = true;
      return;
    }
    const items = keys.map(k => refs[k]);
    btn.textContent = items.map(r => r.short).join('; ');
    btn.addEventListener('click', () => {
      body.innerHTML = items.map(r =>
        `<p><strong>${r.short}</strong> — ${r.authors} (${r.year ?? 'n.d.'}). <em>${r.title}</em>. ${r.journal}.</p>`
      ).join('');
      state.textContent = items.map(r => STATUS_TEXT[r.status] || r.status).join(' · ');
      card?.classList.add('is-on');
    });
  });
}