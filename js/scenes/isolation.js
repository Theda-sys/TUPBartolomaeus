/* ==========================================================================
   Isolation sequence: how the sea basin became a lake (Part 01, #past/travel)
   --------------------------------------------------------------------------
   PURPOSE
     The drawing only; js/scenes/parts.js opens the panel around it. Three
     phases: marine → brackish → freshwater. The land rises, the sea stays
     where it is, one sediment layer is added per phase.
   SOURCE OF THE PICTURE
     Redrawn after Fig. 1A of Theda's Jossavannet manuscript (sill, tide,
     three deposits, isolation contact, core). SCHEMATIC, not to scale, no
     dates: dates need a reference in data/references.json first.
   SEE-THROUGH, BUT CLEAN
     The shapes hide each other on purpose (the ground covers the ends of the
     layers), so they are drawn solid and the whole group .iso-solid is made
     see-through at once (css/parts.css). Never give single shapes an
     opacity. The labels sit in a second group on top, at full strength.
   ========================================================================== */

const NS       = 'http://www.w3.org/2000/svg';

// ---- geometry (SVG units) ------------------------------------------------------
// SEA is fixed on the page. Everything else is in "land" units and moves up with
// the land; how far per phase is set in css/parts.css (.iso-land).
const W = 640, H = 480, SEA = 190;
const LAND  = 'M0 110 C60 120 90 330 230 330 C340 330 350 220 410 220 C470 220 500 350 640 360 L640 700 L0 700 Z';
const layer = y => `M0 ${y - 10} Q230 ${y + 10} 410 ${y - 10} L410 340 L0 340 Z`;
const TOPS  = { marine: 308, brackish: 288, fresh: 266 };   // top of each deposit

export const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};
export function drawBasin() {
  const svg = svgEl('svg', { class: 'part__svg', viewBox: `0 0 ${W} ${H}`, focusable: 'false', 'aria-hidden': 'true' });
  const parts = [];                                      // [element, phases it shows in]
  const on = (e, ...phases) => { parts.push([e, phases]); e.classList.add('iso-fade'); return e; };
  const text = (x, y, t, cls = '', anchor = 'start') => svgEl('text', { class: `iso-text ${cls}`, x, y, 'text-anchor': anchor }, t);

  // brackish water blends into the sea at the sill
  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: 'iso-brackish', gradientUnits: 'userSpaceOnUse', x1: 280, x2: 410, y1: 0, y2: 0 });
  grad.append(svgEl('stop', { offset: 0, class: 'iso-stop' }), svgEl('stop', { offset: 1, class: 'iso-stop', 'stop-opacity': 0 }));
  defs.append(grad);

  const sea   = svgEl('rect', { class: 'iso-sea', x: 0, y: SEA, width: W, height: H });
  const land  = svgEl('g', { class: 'iso-land' });      // shapes that rise
  const names = svgEl('g', { class: 'iso-land' });      // labels that rise with them

  land.append(
    on(svgEl('rect', { x: 0, y: 216, width: 410, height: 124, fill: 'url(#iso-brackish)' }), 1),
    on(svgEl('rect', { class: 'iso-lake', x: 0, y: 222, width: 410, height: 118 }), 2),
    // newest first, so each older deposit covers the lower part of the next
    on(svgEl('path', { class: 'iso-dep iso-dep--fresh',    d: layer(TOPS.fresh) }), 2),
    on(svgEl('path', { class: 'iso-dep iso-dep--brackish', d: layer(TOPS.brackish) }), 1, 2),
    svgEl('path', { class: 'iso-dep iso-dep--marine', d: layer(TOPS.marine) }),
    on(svgEl('path', { class: 'iso-contact', d: `M0 ${TOPS.brackish - 10} Q230 ${TOPS.brackish + 10} 410 ${TOPS.brackish - 10}` }), 2),
    svgEl('path', { class: 'iso-ground', d: LAND })
  );

  // water names
  names.append(
    on(text(230, 254, 'sea water', 't-ink', 'middle'), 0),
    on(text(230, 254, 'brackish water', 't-ink', 'middle'), 1),
    on(text(230, 248, 'fresh water', 't-dark', 'middle'), 2)
  );

  // the core
  const core = on(svgEl('g'), 2);
  core.append(svgEl('rect', { class: 'iso-core', x: 223, y: 260, width: 14, height: 66, rx: 2 }), text(230, 354, 'core', 't-ink', 'middle'));
  names.append(core);

  // key to the deposits, in the same order as the layers
  const key = (y, name, cls, ...phases) => {
    const g = svgEl('g');
    g.append(svgEl('rect', { class: `iso-dep ${cls}`, x: 340, y: y - 11, width: 12, height: 12, rx: 2 }), text(362, y, name));
    return phases.length ? on(g, ...phases) : g;
  };
  const contactKey = on(svgEl('g'), 2);
  contactKey.append(svgEl('line', { class: 'iso-contact', x1: 338, x2: 354, y1: 403, y2: 403 }), text(362, 408, 'isolation contact', 't-amber'));
  names.append(
    key(382, 'freshwater mud', 'iso-dep--fresh', 2),
    contactKey,
    key(434, 'brackish deposit', 'iso-dep--brackish', 1, 2),
    key(460, 'marine silt and mud', 'iso-dep--marine')
  );

  // the land rises
  names.append(on((() => {
    const g = svgEl('g', { class: 'iso-rise' });
    [70, 100, 130].forEach(x => g.append(svgEl('path', { d: `M${x} 434 V404 M${x - 5} 411 L${x} 404 L${x + 5} 411` })));
    g.append(text(100, 460, 'land rises', '', 'middle'));
    return g;
  })(), 1, 2));

  const solid = svgEl('g', { class: 'iso-solid' });
  solid.append(sea, land);
  svg.append(defs, solid, names,
    svgEl('line', { class: 'iso-level', x1: 440, x2: W, y1: SEA, y2: SEA }),
    text(W - 10, SEA - 10, 'sea level', '', 'end'),
    text(W - 40, SEA + 34, 'sea', 't-ink', 'end'));

  return { svg, set: k => parts.forEach(([e, ph]) => e.classList.toggle('is-on', ph.includes(k))) };
}
