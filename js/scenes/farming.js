/* ==========================================================================
   Farming sequence: one landscape, four steps (Part 03, #past/travel)
   --------------------------------------------------------------------------
   PURPOSE
     The drawing only; js/scenes/parts.js opens the panel around it. The view
     never moves, so the eye sees what changes: forest and lake → first fields
     → Bronze Age village → intensive farming. The forest thins at each step.
   SOURCE OF THE PICTURE
     Redrawn as line art after Theda's own drawing (2026-12-30), which was
     blurry when enlarged. SCHEMATIC: no place, no dates, not data.
   HOW IT IS BUILT
     The ground is in perspective: at(X, z) turns a spot on the ground into
     the picture. z = 1 is the front edge, larger z = further away; X runs
     left to right. Everything is drawn from far to near, and each shape is
     filled dark so it hides what stands behind it.
   THE SOIL BAND (2026-12-31)
     Under the front edge the ground is cut open: a narrow band with tiny
     points for the microbes. Echoes the question in the title, so the points
     start moving at once while the landscape follows a moment later.
     NOT A RESULT: nothing here has been measured. The number of points is the
     same in all four steps on purpose; only their spread and links change, so
     the band never says "more" or "fewer". The caption says "not data".
   ========================================================================== */

import { lerp, mulberry32 } from '../lib/motion.js';
import { svgEl } from './isolation.js';

const W = 640, H = 480, HORIZON = 190, EYE = 380;
const at = (X, z) => [EYE + X / z, HORIZON + (H - HORIZON) / z];
const P  = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const path = (cls, d) => svgEl('path', { class: cls, d });
const group = (...kids) => { const g = svgEl('g'); g.append(...kids); return g; };

// ---- things in the landscape: x, y = where they stand, s = size -------------------
const tree = (x, y, s, pointed) => {
  const X = v => x + v * s, Y = v => y - v * s;
  const crown = pointed
    ? `M${P(X(0), Y(62))} C${P(X(5), Y(48))} ${P(X(13), Y(30))} ${P(X(12), Y(12))} Q${P(X(0), Y(6))} ${P(X(-12), Y(12))} C${P(X(-13), Y(30))} ${P(X(-5), Y(48))} ${P(X(0), Y(62))}Z`
    : `M${P(X(-6), Y(16))} C${P(X(-24), Y(16))} ${P(X(-24), Y(34))} ${P(X(-15), Y(37))} C${P(X(-17), Y(52))} ${P(X(-4), Y(58))} ${P(X(2), Y(54))} C${P(X(14), Y(57))} ${P(X(19), Y(45))} ${P(X(15), Y(37))} C${P(X(24), Y(32))} ${P(X(22), Y(16))} ${P(X(6), Y(16))}Z`;
  return group(
    path('farm-solid', crown),
    path('farm-line', `M${P(x, y)} V${Y(34).toFixed(1)} M${P(X(0), Y(24))} L${P(X(7), Y(32))} M${P(X(0), Y(19))} L${P(X(-7), Y(28))}`));
};

const person = (x, y, s) => group(
  svgEl('circle', { class: 'farm-ink', cx: x, cy: y - 19 * s, r: 2.6 * s }),
  path('farm-line', `M${P(x, y - 16 * s)} V${(y - 7 * s).toFixed(1)} L${P(x - 3 * s, y)} M${P(x, y - 7 * s)} L${P(x + 3 * s, y)} M${P(x - 4 * s, y - 9 * s)} L${P(x, y - 14 * s)} L${P(x + 5 * s, y - 10 * s)}`));

const hut = (x, y, s) => {
  const X = v => x + v * s, Y = v => y - v * s;
  let thatch = '';
  for (let k = -3; k <= 3; k++) thatch += `M${P(X(k * 1.2), Y(46))} L${P(X(k * 9.5), Y(19))} `;
  return group(
    path('farm-solid', `M${P(X(-26), Y(20))} V${Y(0).toFixed(1)} H${X(26).toFixed(1)} V${Y(20).toFixed(1)}Z`),
    path('farm-door', `M${P(X(-6), Y(0))} V${Y(14).toFixed(1)} H${X(6).toFixed(1)} V${Y(0).toFixed(1)}Z`),
    path('farm-solid', `M${P(X(0), Y(50))} L${P(X(35), Y(17))} Q${P(X(0), Y(11))} ${P(X(-35), Y(17))}Z`),
    path('farm-thin', thatch),
    path('farm-thin', `M${P(X(2), Y(52))} q${P(6 * s, -8 * s)} 0 ${(-16 * s).toFixed(1)} t0 ${(-16 * s).toFixed(1)}`));
};

const fence = (cx, cy, rx, ry) => {                       // the front half of a ring of posts
  let d = '', rail = '';
  for (let k = 0; k <= 26; k++) {
    const a = Math.PI * k / 26, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
    d += `M${P(x, y)} V${(y - 9).toFixed(1)} `;
    rail += `${k ? 'L' : 'M'}${P(x, y - 5)} `;
  }
  return group(path('farm-line', d), path('farm-thin', rail));
};

const barn = (x, y) => group(
  path('farm-solid', `M${P(x + 58, y)} V${y - 40} a9 7 0 0 1 18 0 V${y}Z`),                      // silo
  path('farm-thin', `M${P(x + 58, y - 28)} h18 M${P(x + 58, y - 15)} h18`),
  path('farm-solid', `M${P(x, y)} V${y - 18} L${P(x + 11, y - 30)} H${x + 50} V${y}Z`),
  path('farm-solid', `M${P(x, y)} V${y - 18} L${P(x + 11, y - 30)} L${P(x + 22, y - 18)} V${y}Z`),
  path('farm-thin', `M${P(x + 22, y - 18)} H${x + 50} M${P(x + 6, y)} v-11 h10 v11`));

const tractor = (x, y) => group(
  path('farm-solid', `M${P(x - 4, y - 14)} V${y - 34} H${x + 16} L${P(x + 19, y - 22)} H${x + 42} V${y - 9} H${x}Z`),
  path('farm-line', `M${P(x + 34, y - 22)} v-10`),
  svgEl('circle', { class: 'farm-solid', cx: x + 3, cy: y - 11, r: 11 }),
  svgEl('circle', { class: 'farm-line', cx: x + 3, cy: y - 11, r: 4 }),
  svgEl('circle', { class: 'farm-solid', cx: x + 37, cy: y - 6, r: 6.5 }));

// a field from X0 to X1 and from z0 (near) to z1 (far), with ploughed rows
const field = (X0, X1, z0, z1, rows, tone = '') => {
  let furrows = '';
  for (let k = 1; k < rows; k++) {
    const X = X0 + (X1 - X0) * k / rows;
    furrows += `M${P(...at(X, z0))} L${P(...at(X, z1))} `;
  }
  return group(
    path(`farm-field ${tone}`, `M${P(...at(X0, z0))} L${P(...at(X1, z0))} L${P(...at(X1, z1))} L${P(...at(X0, z1))}Z`),
    path('farm-furrow', furrows));
};

// ---- EDIT HERE: the soil band ------------------------------------------------------
const SOIL   = { top: H, bottom: H + 74, cols: 20, rows: 4 };      // cols x rows = number of points, in every step
const REACH  = 36;                                                  // longest link. Higher = more links
const SPREAD = [                                                    // one entry per step
  { groups: 0 },                                                    // before farming: evenly spread, one web
  { groups: 9, pull: 0.35 },                                        // first fields: loose patches
  { groups: 6, pull: 0.60 },                                        // Bronze Age: clearer patches
  { groups: 0, flat: 0.9 }                                          // intensive farming: flat rows, like the furrows above
];

const drawSoil = on => {
  const { top, bottom, cols, rows } = SOIL, rand = mulberry32(5);
  const stepX = (W - 28) / cols, stepY = (bottom - top - 22) / rows;
  const grid = Array.from({ length: cols * rows }, (_, i) => ({
    x: 14 + (i % cols + 0.5) * stepX, y: top + 11 + (Math.floor(i / cols) + 0.5) * stepY,
    jx: (rand() - 0.5) * stepX * 0.8, jy: (rand() - 0.5) * stepY * 0.8
  }));
  const places = SPREAD.map(({ groups, pull = 0, flat = 0 }) => grid.map(p => {
    let x = p.x + p.jx * (1 - flat), y = p.y + p.jy * (1 - flat);
    if (groups) {                                                   // drawn towards the middle of the nearest patch
      const w = W / groups, cx = (Math.floor(x / w) + 0.5) * w;
      x = lerp(x, cx, pull);
      y = lerp(y, (top + bottom) / 2, pull * 0.3);
    }
    return { x, y };
  }));
  const links = pts => {                                            // each point to its two nearest neighbours
    const have = new Set();
    let d = '';
    pts.forEach((p, i) => pts.map((q, j) => [Math.hypot(p.x - q.x, p.y - q.y), j])
      .filter(([r, j]) => j !== i && r < REACH).sort((a, b) => a[0] - b[0]).slice(0, 2)
      .forEach(([, j]) => {
        const key = `${Math.min(i, j)}:${Math.max(i, j)}`;
        if (have.has(key)) return;
        have.add(key);
        d += `M${P(p.x, p.y)} L${P(pts[j].x, pts[j].y)} `;
      }));
    return d;
  };
  const dots = grid.map((_, i) => svgEl('circle', { class: `soil-dot ${i % 3 ? '' : 'is-green'}`, r: 1.2 }));
  const el = group(
    svgEl('rect', { class: 'soil-band', x: 0, y: top, width: W, height: bottom - top }),
    path('farm-line', `M0 ${top} H${W}`),
    ...places.map((pts, k) => on(path('soil-link', links(pts)), k)),
    ...dots);
  return { el, set: k => dots.forEach((c, i) => { c.style.transform = `translate(${places[k][i].x.toFixed(1)}px, ${places[k][i].y.toFixed(1)}px)`; }) };
};

export function drawFarming() {
  const svg = svgEl('svg', { class: 'part__svg', viewBox: `0 84 ${W} ${SOIL.bottom - 84}`, focusable: 'false', 'aria-hidden': 'true' });
  const parts = [];                                       // [element, steps it shows in]
  const on = (e, ...steps) => { parts.push([e, steps]); e.classList.add('iso-fade'); return e; };

  // ---- always there: hills, ground, lake -----------------------------------------
  svg.append(
    path('farm-hill', `M0 168 C70 120 130 118 200 160 C250 130 320 122 380 158 C440 128 520 112 640 156 V${HORIZON + 4} H0Z`),
    path('farm-hill', 'M0 186 C90 150 190 158 270 184 C360 152 470 156 640 182 V200 H0Z'),
    svgEl('rect', { class: 'farm-ground', x: 0, y: HORIZON, width: W, height: H - HORIZON }),
    path('farm-line', `M0 ${HORIZON} H${W}`),
    path('farm-lake', 'M-10 268 C60 246 190 250 236 278 C262 298 214 334 120 340 C60 344 10 340 -10 336Z'),
    path('farm-thin', 'M20 284 h54 M96 276 h40 M60 304 h70 M150 298 h42 M24 322 h48 M104 322 h60'));

  // ---- fields, far to near -----------------------------------------------------------
  // step 3 fills everything right of the lake
  const big = svgEl('g');
  [[5.2, 11, 900, 9], [2.75, 4.8, 420, 9], [1.62, 2.6, 300, 10], [0.98, 1.54, 270, 12]].forEach(([z0, z1, w, rows], b) => {
    for (let k = 0, X = -135; X < 270 * z1; k++, X += w + 16 * z0) big.append(field(X, X + w, z0, z1, rows, (k + b) % 2 ? 'is-b' : ''));
  });
  svg.append(on(big, 3));
  const small = [[20, 185, 'is-b'], [205, 370, '']];
  small.forEach(([a, b, t]) => svg.append(on(field(a, b, 1.75, 2.5, 7, t), 1, 2)));
  svg.append(on(field(-150, 0, 1.75, 2.5, 7), 2), on(field(60, 250, 1.25, 1.64, 7), 2));

  // ---- what stands on the ground, sorted far to near so nearer things cover the rest ----
  const things = [];                                      // [y, element]
  const put = (y, e, ...steps) => things.push([y, on(e, ...steps)]);
  // trees: x, y, how many steps they survive (4 = never cut)
  const rand = mulberry32(12);
  [[24, 236, 4], [66, 228, 3], [104, 238, 4], [150, 230, 3], [196, 240, 3], [236, 228, 2], [272, 240, 2],
   [306, 226, 1], [338, 244, 1], [372, 230, 1], [404, 242, 1], [440, 228, 1], [474, 246, 1], [508, 230, 2], [546, 244, 3], [584, 230, 3], [618, 246, 3],
   [300, 292, 1], [344, 318, 1], [392, 300, 1], [436, 330, 1], [486, 296, 1], [532, 326, 1], [582, 300, 2], [622, 338, 3],
   [270, 372, 2], [330, 398, 1], [398, 382, 1], [458, 408, 1], [524, 386, 1], [596, 412, 3],
   [40, 392, 4], [104, 420, 3], [176, 396, 3], [232, 446, 2], [330, 462, 1], [430, 468, 1], [540, 466, 2]
  ].forEach(([x, y, last]) => {
    const s = 0.42 + (y - 226) / 240 * 0.95;
    put(y, tree(x, y, s * (0.9 + rand() * 0.25), rand() < 0.3), ...[0, 1, 2, 3].slice(0, last));
  });
  put(366, person(246, 366, 1.15), 0);
  put(374, person(262, 374, 1.15), 0);
  put(352, person(402, 376, 1.2), 1);
  put(284, hut(356, 284, 0.8), 2);
  put(286, hut(474, 286, 0.8), 2);
  put(292, hut(414, 293, 1.05), 2);
  put(293, fence(414, 290, 104, 14), 2);
  put(212, barn(520, 214), 3);
  put(330, tractor(440, 338), 3);
  things.sort((a, b) => a[0] - b[0]).forEach(([, e]) => svg.append(e));

  const soil = drawSoil(on);                                // last: it covers whatever reaches over the front edge
  svg.append(soil.el);

  return { svg, set: k => { soil.set(k); parts.forEach(([e, st]) => e.classList.toggle('is-on', st.includes(k))); } };
}
