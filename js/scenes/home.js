/* Stage 2: HOME
   The network is already there from the loading page. The picture comes up
   slowly out of the black behind it (body.is-arriving, --home-arrive in
   css/home.css), the headline settles in, and the field starts to answer
   the pointer or finger. The hints are plain links
   (#microbes, #past); stage 3 (nav.js) does the travelling. */

const ARRIVE_MS = 8000;      // must outlast --home-arrive

export async function startHome(field) {
  const body = document.body;
  if (!field.reduced) {
    body.classList.add('is-arriving');
    setTimeout(() => body.classList.remove('is-arriving'), ARRIVE_MS);
  }
  const grown = field.growNetwork();
  // not when the address opened another page, e.g. #microbes
  setTimeout(() => { if (body.dataset.realm === 'home') body.classList.add('is-home'); }, field.reduced ? 0 : 1100);
  await grown;
  field.setInteractive(true);

  // the two plates preview where they lead: Space gathers the network, Time lays it in layers
  [['.hint--left', 'gather'], ['.hint--down', 'layers']].forEach(([sel, name]) => {
    const link = document.querySelector(sel);
    const on = () => field.setPreview(name), off = () => field.setPreview(null);
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); });
    link.addEventListener('pointerleave', off);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) on(); });
    link.addEventListener('blur', off);
  });

  // the name steps aside while the news are being read
  const realm = document.querySelector('.realm--home');
  realm.addEventListener('scroll', () => body.classList.toggle('is-below', realm.scrollTop > innerHeight * 0.4), { passive: true });

  const skipBtn = document.querySelector('.skip-news');
  const news = document.getElementById('news');
  if (skipBtn && news) {
    skipBtn.addEventListener('click', () => {
      news.scrollIntoView({ behavior: field.reduced ? 'auto' : 'smooth', block: 'start' });
    });
  }
}
