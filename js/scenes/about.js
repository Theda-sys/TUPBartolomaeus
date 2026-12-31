/* "Theda" on the starting page: opens dialog#about (summary, CV, publications,
   science communication). All text and links are in index.html. */

import { prefersReducedMotion } from '../lib/motion.js';

const CLOSE_MS = 300;      // must match about-out in css/about.css

export function initAbout() {
  const opener = document.getElementById('about-open');
  const panel  = document.getElementById('about');
  if (!opener || !panel) return;

  opener.addEventListener('click', () => {
    panel.showModal();                                 // focus return is built in
    panel.querySelector('.about__title').focus({ preventScroll: true });
  });
  const close = () => {                                // slides out, then closes
    if (!panel.open || panel.classList.contains('is-closing')) return;
    if (prefersReducedMotion()) { panel.close(); return; }
    panel.classList.add('is-closing');
    setTimeout(() => panel.close(), CLOSE_MS);
  };
  panel.addEventListener('close', () => panel.classList.remove('is-closing'));
  panel.addEventListener('cancel', e => { e.preventDefault(); close(); });      // Escape
  panel.querySelector('.about__close').addEventListener('click', close);
  panel.addEventListener('click', e => {               // a click beside the panel closes it
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) close();
  });

  // the world (nav.js) stays put while the panel is open
  ['keydown', 'wheel', 'touchstart', 'touchend'].forEach(t =>
    panel.addEventListener(t, e => e.stopPropagation(), { passive: true }));
}
