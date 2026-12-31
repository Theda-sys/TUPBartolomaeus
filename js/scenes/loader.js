/* Stage 1: loader
   The network of the starting page appears node by node, in its place, while
   the fonts and the background picture load.
   The counter shows the smaller of "time passed" and "files loaded", so it
   only reaches 100 when both are done.
   Timing (brief + PLAN section 2):
     first visit      at least 2.5 s
     return visit     at least 1.4 s (same browser session)
     reduced motion   at least 0.5 s
     never longer than 5 s; slow files keep loading in the background.
   Add ?intro to the address to see the full first-visit loader again. */

import { clamp, easeInOutSine } from '../lib/motion.js';

const FIRST_VISIT_MS = 2500;
const RETURN_MS      = 1400;     // was 800: too short to read the headline
const REDUCED_MS     = 500;
const MAX_MS         = 5000;

export function runLoader(field, { fonts = [], waits = [] } = {}) {
  const countEl = document.getElementById('loader-count');

  let seen = false;
  try { seen = sessionStorage.getItem('mw-seen') === '1'; } catch (_) { /* private mode */ }
  if (new URLSearchParams(location.search).has('intro')) seen = false;
  const minMs = field.reduced ? REDUCED_MS : seen ? RETURN_MS : FIRST_VISIT_MS;

  const total = fonts.length + waits.length;
  let done = 0;
  const tick = () => { done += 1; };
  fonts.forEach(f => document.fonts.load(f).then(tick, tick));
  waits.forEach(p => p.then(tick, tick));

  return new Promise(resolve => {
    const t0 = performance.now();
    let shown = 0;
    const frame = now => {
      const elapsed  = now - t0;
      const timeFrac = easeInOutSine(clamp(elapsed / minMs));
      const loadFrac = total ? done / total : 1;
      const target   = elapsed >= MAX_MS ? 1 : Math.min(timeFrac, loadFrac);

      shown += (target - shown) * (field.reduced ? 1 : 0.14);
      if (target === 1 && shown > 0.996) shown = 1;

      field.setFill(shown);
      countEl.textContent = String(Math.round(shown * 100)).padStart(2, '0');

      if (shown < 1) { requestAnimationFrame(frame); return; }

      try { sessionStorage.setItem('mw-seen', '1'); } catch (_) { /* private mode */ }
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-loaded');
      resolve();
    };
    requestAnimationFrame(frame);
  });
}
