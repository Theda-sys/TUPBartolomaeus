/* ==========================================================================
   Stage 7: DNA damage, a two-part schematic (DOWN, below the sediment column)
   --------------------------------------------------------------------------
   PURPOSE
     "How we know ancient DNA is ancient." Four presets age the DNA:
       fresh    "01 / Intact"            every letter as it was
       older    "02 / 10² yr"            a few changes, only at the ends
       much     "03 / 10³ yr"            more changes, still at the ends
       smile    "04 / Terminal profile"  the full pattern
     Upper panel: short reads lined up under a reference, 5′ → 3′. Only the two
     ends of each read are shown (END letters each); the dashed line is the middle.
     Lower panel: how often a letter changed, against the distance from the end.
     Called by js/scenes/past.js: show(state), hide(), reset(). Page scroll only
     brings the figure in at "fresh"; the presets do the rest.
   SCHEMATIC, NOT DATA
     Letters, changes and both curves are made up to show the shape, and the
     caption says so. The y axis has no numbers on purpose.
   THE YEARS ARE ILLUSTRATIVE
     Damage depends on conditions (temperature and more), not on time alone, and
     no source in literature/ supports a level of damage at 10² or 10³ years. The
     years were taken out for that reason, then asked for again in Theda's brief
     of 2026-12-31. So the caption calls them illustrative: keep the two together.
   COLOURS
     amber = changed by damage · ocean green = could change, still intact ·
     bone = every other letter. The curve runs from green (low) to amber (high).
   REDUCED MOTION
     Each preset is shown at once.
   ========================================================================== */

import { clamp } from '../lib/motion.js';

const NS     = 'http://www.w3.org/2000/svg';
const STATES = ['fresh', 'older', 'much', 'smile'];   // same order as the presets (index.html)
const CAPTION = 'Schematic · made-up reads, not data · ages illustrative';

// ---- EDIT HERE: the made-up reads ------------------------------------------------
// In the left half only C changes (to T), in the right half only G (to A).
const LEFT  = 'CCACGTAGCTA';      // first letters of the read, from the 5′ end
const RIGHT = 'TACAGTAGTGG';      // last letters, up to the 3′ end
// one line per read: letter position (0 = 5′ end, 21 = 3′ end) → preset at which it changes (1 to 3)
const READS = [
  { 0: 1, 20: 3 },
  { 1: 3, 21: 2 },
  { 0: 2 },
  { 3: 3, 21: 1 },
  { 0: 2, 21: 3 },
  { 1: 2, 18: 3 }
];

// ---- EDIT HERE: the curve --------------------------------------------------------
const LEVEL         = [0, 0.25, 0.6, 1];   // height of the smile at each preset
const BP            = 25;     // bases shown from each end
const LAMBDA        = 3.5;    // bases over which the change falls off. Lower = narrower smile
const FLOOR_ANCIENT = 0.05;   // ancient curve in the middle of the read (share of plot height)
const FLOOR_MODERN  = 0.02;   // the flat modern line
const MOVE_MS       = 900;    // the curve moving from one preset to the next
const SMALL_PX      = 11;     // px on screen for the small labels, at any scale
const SMALL_UNITS   = [9, 16];   // limits in SVG units. Above 16 the labels start to collide

// ---- geometry (SVG units) ----------------------------------------------------------
const W = 560, H = 475;
const REF    = LEFT + RIGHT;
const END    = LEFT.length;
const A0 = 50, A1 = 250, B0 = 310, B1 = 510;      // left half and right half, shared by both panels
const x      = i => i < END ? A0 + i * 20 : B0 + (i - END) * 20;
const REF_Y  = 54, READ_Y = 84, READ_DY = 20;
const TOP_H  = 206, LOW_Y = 218;
const PEAK   = 262, ZERO = 412;
const yOf    = f => ZERO - (ZERO - PEAK) * f;
const bpX    = (d, right) => { const s = ((d - 1) / (BP - 1)) * (A1 - A0); return right ? B1 - s : A0 + s; };
const smile  = (d, level) => FLOOR_ANCIENT + (1 - FLOOR_ANCIENT) * level * Math.exp(-(d - 1) / LAMBDA);

const svgEl = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const line  = (cls, x1, y1, x2, y2) => svgEl('line', { class: cls, x1, y1, x2, y2 });
const small = (x_, y_, text, anchor = 'start', cls = '') => svgEl('text', { class: `t-small ${cls}`, x: x_, y: y_, 'text-anchor': anchor }, text);

export function initDamage(root, reduced) {
  const caption = root.querySelector('.damage__caption');
  const list    = root.querySelector('.damage__presets');
  const presets = [...list.querySelectorAll('.damage__preset')];
  const scroll  = root.parentElement.querySelector('.realm__scroll');
  caption.textContent = CAPTION;

  const svg = svgEl('svg', { class: 'damage__svg', viewBox: `0 0 ${W} ${H}`, focusable: 'false', 'aria-hidden': 'true' });
  caption.before(svg);

  // ---- upper panel: the reads --------------------------------------------------------
  svg.append(
    svgEl('rect', { class: 'd-panel', x: 0.5, y: 0.5, width: W - 1, height: TOP_H }),
    small(A0 - 6, 26, 'Short reads, 5′ → 3′'),
    small(26, REF_Y, '5′', 'middle'), small(W - 26, REF_Y, '3′', 'middle'),
    line('d-rule', A0 - 10, REF_Y + 10, B1 + 10, REF_Y + 10));
  [...REF].forEach((ch, i) => svg.append(svgEl('text', { class: 'd-letter is-ref', x: x(i), y: REF_Y }, ch)));

  const cells = [];                                      // the letters that change: { text, box, at, from, to }
  READS.forEach((changes, r) => {
    const y = READ_Y + r * READ_DY;
    svg.append(line('d-gap', A1 + 14, y - 4, B0 - 14, y - 4));
    [...REF].forEach((ch, i) => {
      const open = i < END ? ch === 'C' : ch === 'G';    // this letter could change
      const text = svgEl('text', { class: `d-letter ${open ? 'is-open' : ''}`, x: x(i), y }, ch);
      if (changes[i]) {
        const box = svgEl('rect', { class: 'd-box', x: x(i) - 8, y: y - 13, width: 16, height: 17 });
        svg.append(box);
        cells.push({ text, box, at: changes[i], from: ch, to: ch === 'C' ? 'T' : 'A' });
      }
      svg.append(text);
    });
  });

  // ---- lower panel: the smile plot -----------------------------------------------------
  const curveL = svgEl('path', { class: 'd-line', stroke: 'url(#d-heat)' });
  const curveR = svgEl('path', { class: 'd-line', stroke: 'url(#d-heat)' });
  svg.append(
    svgEl('defs', {}, svgEl('linearGradient', { id: 'd-heat', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: ZERO, y2: PEAK },
      svgEl('stop', { offset: '0.06', class: 'd-stop-low' }), svgEl('stop', { offset: '0.4', class: 'd-stop-high' }))),
    svgEl('rect', { class: 'd-panel', x: 0.5, y: LOW_Y, width: W - 1, height: H - LOW_Y - 0.5 }),
    small(A0 - 6, PEAK - 18, '↑ Substitution frequency'),
    line('d-axis', A0, PEAK, A0, ZERO), line('d-axis', A0, ZERO, A1, ZERO),
    line('d-axis', B1, PEAK, B1, ZERO), line('d-axis', B0, ZERO, B1, ZERO),
    small(W / 2, ZERO + 42, `1–${BP} bp from terminus`, 'middle'),
    small(A0 + 36, PEAK + 10, 'C→T', 'start', 't-ancient'),
    small(B1 - 36, PEAK + 10, 'G→A', 'end', 't-ancient'),
    line('d-line d-line--modern', A0, yOf(FLOOR_MODERN), A1, yOf(FLOOR_MODERN)),
    line('d-line d-line--modern', B0, yOf(FLOOR_MODERN), B1, yOf(FLOOR_MODERN)),
    curveL, curveR,
    line('d-line d-key', 176, PEAK + 36, 198, PEAK + 36),      small(208, PEAK + 40, 'Ancient DNA', 'start', 't-ink'),
    line('d-line d-line--modern', 176, PEAK + 58, 198, PEAK + 58), small(208, PEAK + 62, 'Modern contamination'));
  [1, 10, BP].forEach(d => [false, true].forEach(right => {
    const px = bpX(d, right);
    svg.append(line('d-axis', px, ZERO, px, ZERO + 5), small(px, ZERO + 20, String(d), 'middle'));
  }));

  let level = 0;
  const drawCurve = v => {
    level = v;
    [[curveL, false], [curveR, true]].forEach(([path, right]) => {
      let d = '';
      for (let b = 1; b <= BP; b += 0.5) d += `${d ? 'L' : 'M'}${bpX(b, right).toFixed(1)} ${yOf(smile(b, v)).toFixed(1)}`;
      path.setAttribute('d', d);
    });
  };
  let raf = 0;
  const moveCurve = (to, instant) => {
    cancelAnimationFrame(raf);
    if (instant || reduced) { drawCurve(to); return; }
    const from = level, t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / MOVE_MS);
      drawCurve(from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * t)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  // ---- small labels stay readable at any scale -------------------------------------------
  const fit = () => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const s = Math.min(r.width / W, r.height / H);
    svg.style.setProperty('--small', `${clamp(SMALL_PX / s, ...SMALL_UNITS).toFixed(1)}px`);
  };
  let timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(fit, 150); });

  // ---- the presets -------------------------------------------------------------------------
  const goTo = (to, instant = false) => {
    cells.forEach(c => {
      const changed = c.at <= to;
      c.text.textContent = changed ? c.to : c.from;
      c.text.classList.toggle('is-damage', changed);
      c.box.classList.toggle('is-on', changed);
    });
    moveCurve(LEVEL[to], instant);
    presets.forEach((b, i) => {
      b.classList.toggle('is-here', i === to);
      b.setAttribute('aria-pressed', String(i === to));
    });
  };
  presets.forEach((b, i) => b.addEventListener('click', () => goTo(i)));
  list.addEventListener('wheel', e => scroll.scrollBy({ top: e.deltaY }), { passive: true });   // over the presets the story scrolls on

  fit();
  goTo(0, true);

  return {
    show(name) {
      const to = STATES.indexOf(name);
      if (to < 0) return;
      root.classList.add('is-on');
      fit();
      goTo(to);
    },
    hide() { root.classList.remove('is-on'); },
    reset() { goTo(0, true); }                           // back to intact DNA (called on arrival, while hidden)
  };
}
