/* ==========================================================================
   Stage 8: travel back in time, the build-up (#past/travel)
   --------------------------------------------------------------------------
   PURPOSE
     The end of the story (brief §2: "Journey back, then a build-up"). After
     the journey down the sediment column (played by js/scenes/past.js), the
     one field stacks itself from the bottom up, one layer after another:
       microbes  →  plants & fungi  →  invertebrates  →  vertebrates
     Microbes are the widest and fullest layer, at the bottom; each layer
     above is narrower. Connections run inside each layer and down to the
     layer below, and a few reach from the top straight back to the microbes.
     Copy: "Microbes build the foundation. Other life stacks on top."
   CONCEPTUAL DIAGRAM, NOT A TIMELINE
     Labelled "Conceptual diagram · not a timeline, not to scale". The order
     of the layers shows what rests on what, not when each group appeared:
     read as a timeline, "plants & fungi" before "invertebrates" would be
     debatable.
   LEFT OUT ON PURPOSE (provisional, TODO.md)
     The brief's last steps, "environmental change → microbes respond → the
     system stabilises", and the line "the microbes respond first, and their
     response helps the whole system settle again": no note in literature/
     supports them. To add them later: the copy goes in index.html (with a
     reference), and the field would need one more shape step here.
   REDUCED MOTION
     The finished stack appears at once, labels and text without delays.
   ========================================================================== */

import { clamp, mulberry32 } from '../lib/motion.js';

const WIDE_MIN = 900;      // px; must match the 900px breakpoint in css/travel.css
const BUILD_S  = 2.0;      // s for the whole stack to build, bottom layer first. Higher = slower
const DIM      = 0.95;     // field brightness while the stack stands
const GAP      = 0.05;     // space between layers (share of the picture's height)

// the layers, bottom up: share of the dots, height and width (shares of the picture area)
const LAYERS = [
  { share: 0.46, h: 0.27, w: 1.00 },   // microbes: the most dots, the widest
  { share: 0.24, h: 0.21, w: 0.74 },   // plants & fungi
  { share: 0.17, h: 0.19, w: 0.52 },   // invertebrates
  { share: 0.13, h: 0.18, w: 0.33 }    // vertebrates
];

// the picture area: right part on wide screens, top part on narrow ones
const area = () => innerWidth > WIDE_MIN
  ? { x: innerWidth * 0.47, y: innerHeight * 0.13, w: innerWidth * 0.40, h: innerHeight * 0.72 }
  : { x: innerWidth * 0.06, y: innerHeight * 0.09, w: innerWidth * 0.88, h: innerHeight * 0.36 };

export function initTravel(field) {
  const el     = document.querySelector('.travel');
  const labels = [...el.querySelectorAll('.travel__layers li')];
  const n      = field.nodeCount;

  // three fixed random numbers per node: the same dot lands in the same place every time
  const rand = mulberry32(31);
  const U = Array.from({ length: n }, () => [rand(), rand(), rand()]);

  let built = false;

  const shape = () => {
    const A = area();
    const counts = LAYERS.map(l => Math.floor(l.share * n));
    counts[0] += n - counts.reduce((a, b) => a + b, 0);       // leftovers go to the microbes

    // band rectangles, from the bottom of the area upwards
    let bottom = A.y + A.h;
    const bands = LAYERS.map(l => {
      const h = l.h * A.h, w = l.w * A.w;
      const b = { x: A.x + (A.w - w) / 2, y: bottom - h, w, h };
      bottom = b.y - GAP * A.h;
      return b;
    });

    const positions = [], groups = [], delays = [];
    let b = 0, left = counts[0];
    for (let i = 0; i < n; i++) {
      while (left === 0 && b < LAYERS.length - 1) left = counts[++b];
      left--;
      const r = bands[b], [u, v, w] = U[i];
      // a soft lens rather than a box: each layer thins out towards its ends
      const thick = 0.3 + 0.7 * Math.sqrt(1 - (2 * u - 1) ** 2);
      positions.push({ x: r.x + u * r.w, y: r.y + r.h / 2 + (v - 0.5) * r.h * thick });
      groups.push(b);
      delays.push(clamp(b / LAYERS.length + w * 0.08));    // the bottom layer starts first
    }
    return { positions, groups, delays, k: 2, cross: 12, seed: 31, bands };
  };

  // each label sits on its layer and fades in as the layer lands
  const place = (bands, animate) => labels.forEach((li, k) => {
    const r = bands[k];
    li.style.left = `${r.x + r.w / 2}px`;
    li.style.top  = `${r.y + r.h / 2}px`;
    // the layer lands when its last dots arrive: (start share + 0.4) of BUILD_S, see field.js delaySpread
    li.style.transitionDelay = animate ? `${((k / LAYERS.length) * 0.6 + 0.3) * BUILD_S}s` : '0s';
  });

  return {
    start() {
      const s = shape();
      const animate = !field.reduced;
      built = true;
      field.setDim(DIM);
      field.morphTo({ ...s, seconds: animate ? BUILD_S : 0 });
      place(s.bands, animate);
      el.classList.toggle('is-instant', !animate);
      requestAnimationFrame(() => el.classList.add('is-built'));
    },
    stop() {
      built = false;
      el.classList.remove('is-built');
    },
    // after a resize: re-measure, the dots follow, no build-up again
    refit() {
      if (!built) return;
      const s = shape();
      field.morphTo({ ...s, seconds: 0 });
      place(s.bands, false);
    }
  };
}
