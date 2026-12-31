/* ==========================================================================
   Stage 4: Microbes are everywhere (LEFT)
   --------------------------------------------------------------------------
   A short scroll story. The one field changes shape for each beat; the text
   scrolls past while the shape stays in its area (right half on wide
   screens, top part on narrow ones).
     intro       loose scatter                       drift
     enemies     separated sub-clusters, sparse ties  walls
     coupling    clusters closer, faint bridges       coupling
     sympoiesis  unified breathing web                web
     places      four connected colonies = the four clickable places
                 (shown after the button; each opens a scene, see places.js)
   All shapes are conceptual pictures, not data. They carry no on-page label:
   Theda removed "Conceptual picture, not data" on 2026-12-18 (it overlapped
   the text).
   While a place scene is open, places.js owns the field; coming back, the
   four colonies return and the place just visited gets the focus.
   ========================================================================== */

import { mulberry32 } from '../lib/motion.js';

const WIDE_MIN = 900;            // px; must match the 900px breakpoint in base.css
const FIELD_BRIGHT = 0.95;       // field brightness while this place is open
const NODE_SIZE    = 1;       // size of the nodes. 1 = as in Ocean, like every other network

const area = () => innerWidth > WIDE_MIN
  ? { x: innerWidth * 0.47, y: innerHeight * 0.14, w: innerWidth * 0.44, h: innerHeight * 0.72 }
  : { x: innerWidth * 0.06, y: innerHeight * 0.10, w: innerWidth * 0.88, h: innerHeight * 0.40 };

export function initMicrobes(field) {
  const realm      = document.querySelector('.realm--microbes');
  const scroll     = realm.querySelector('.realm__scroll');
  const beats      = [...realm.querySelectorAll('.beat')];
  const placesList = realm.querySelector('.places');
  const placesBeat = realm.querySelector('.beat--places');
  const button     = realm.querySelector('.makewith');
  const morphPts   = [...realm.querySelectorAll('[data-morph]')];

  const rand = mulberry32(4);
  const U = Array.from({ length: field.nodeCount }, () => [rand(), rand()]);

  let active    = false;
  let shape     = null;
  let sceneOpen = false;
  let lastPlace = null;

  const shapes = {
    drift() {
      const A = area();
      const motion = (i, t) => {
        const phase = U[i][0] * Math.PI * 2;
        return [Math.sin(t * 0.4 + phase) * 2.5, Math.cos(t * 0.3 + phase * 1.3) * 2.5];
      };
      return { positions: U.map(([u, v]) => ({ x: A.x + u * A.w, y: A.y + v * A.h })), k: 2, seed: 11, motion };
    },
    walls() {
      // isolation: tight separated clusters with sparse intra-links, no cross-group links
      const A = area(), cols = 3, rows = 2;
      const gap  = Math.min(A.w, A.h) * 0.14;             // wider gap than before — visible isolation
      const size = Math.min((A.w - gap * (cols - 1)) / cols, (A.h - gap * (rows - 1)) / rows);
      const ox = A.x + (A.w - (size * cols + gap * (cols - 1))) / 2;
      const oy = A.y + (A.h - (size * rows + gap * (rows - 1))) / 2;
      const boxes = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        boxes.push({ x: ox + c * (size + gap), y: oy + r * (size + gap), w: size, h: size });
      }
      const pad = size * 0.22;                              // tighter packing inside each box
      const groups = U.map((_, i) => i % boxes.length);
      const positions = U.map(([u, v], i) => {
        const b = boxes[groups[i]];
        return { x: b.x + pad + u * (b.w - 2 * pad), y: b.y + pad + v * (b.h - 2 * pad) };
      });
      // explicit sparse edges: only 1 nearest-neighbour within each box, all type 'tie' (thin/faint)
      const edges = [];
      const have = new Set();
      const kk = (a, b) => a < b ? (a << 10) | b : (b << 10) | a;
      for (let i = 0; i < positions.length; i++) {
        let best = -1, bestD = Infinity;
        for (let j = 0; j < positions.length; j++) {
          if (j === i || groups[j] !== groups[i]) continue;
          const dx = positions[i].x - positions[j].x, dy = positions[i].y - positions[j].y;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = j; }
        }
        if (best >= 0 && !have.has(kk(i, best))) {
          have.add(kk(i, best));
          edges.push([Math.min(i, best), Math.max(i, best), 'tie']);
        }
      }
      const motion = (i, t) => {
        const phase = U[i][0] * Math.PI * 2;
        return [Math.sin(t * 0.6 + phase) * 1.4, Math.cos(t * 0.5 + phase * 0.7) * 1.4];
      };
      return { positions, groups, edges, motion };
    },
    coupling() {
      // clusters drift closer; faint temporary bridges form across gaps
      const A = area(), cols = 3, rows = 2;
      const gap  = Math.min(A.w, A.h) * 0.06;             // much tighter than walls (0.14)
      const size = Math.min((A.w - gap * (cols - 1)) / cols, (A.h - gap * (rows - 1)) / rows);
      const ox = A.x + (A.w - (size * cols + gap * (cols - 1))) / 2;
      const oy = A.y + (A.h - (size * rows + gap * (rows - 1))) / 2;
      const boxes = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        boxes.push({ x: ox + c * (size + gap), y: oy + r * (size + gap), w: size, h: size });
      }
      const pad = size * 0.14;
      const groups = U.map((_, i) => i % boxes.length);
      const positions = U.map(([u, v], i) => {
        const b = boxes[groups[i]];
        return { x: b.x + pad + u * (b.w - 2 * pad), y: b.y + pad + v * (b.h - 2 * pad) };
      });
      // intra-cluster k=2 + sparse cross-group bridges as 'tie'
      const edges = [];
      const have = new Set();
      const kk = (a, b) => a < b ? (a << 10) | b : (b << 10) | a;
      const degree = new Array(positions.length).fill(0);
      for (let i = 0; i < positions.length; i++) {
        if (degree[i] >= 2) continue;
        const dists = [];
        for (let j = 0; j < positions.length; j++) {
          if (j === i || groups[j] !== groups[i]) continue;
          const dx = positions[i].x - positions[j].x, dy = positions[i].y - positions[j].y;
          dists.push({ j, d: dx * dx + dy * dy });
        }
        dists.sort((a, b) => a.d - b.d);
        for (const { j } of dists) {
          if (degree[i] >= 2 || degree[j] >= 2) break;
          const k = kk(i, j);
          if (have.has(k)) continue;
          have.add(k);
          edges.push([i, j, 'web']);
          degree[i]++; degree[j]++;
        }
      }
      // cross-group bridges
      const r2 = mulberry32(50);
      let bridgeCount = 0;
      for (let attempt = 0; attempt < 120 && bridgeCount < 6; attempt++) {
        const a = Math.floor(r2() * positions.length);
        const b = Math.floor(r2() * positions.length);
        if (a === b || groups[a] === groups[b]) continue;
        const k = kk(a, b);
        if (have.has(k)) continue;
        const dx = positions[a].x - positions[b].x, dy = positions[a].y - positions[b].y;
        if (dx * dx + dy * dy > (size * 1.6) * (size * 1.6)) continue;
        have.add(k);
        edges.push([a, b, 'tie']);
        bridgeCount++;
      }
      const motion = (i, t) => {
        const phase = U[i][0] * Math.PI * 2;
        return [Math.sin(t * 0.5 + phase) * 1.8, Math.cos(t * 0.4 + phase * 1.1) * 1.8];
      };
      return { positions, groups, edges, motion };
    },
    web() {
      const A = area();
      const cx = A.x + A.w / 2, cy = A.y + A.h / 2, rx = A.w * 0.46, ry = A.h * 0.46;
      const positions = U.map(([u, v]) => {
        const r = Math.sqrt(u), a = v * Math.PI * 2;
        return { x: cx + Math.cos(a) * r * rx, y: cy + Math.sin(a) * r * ry };
      });
      const motion = (i, t) => {
        const phase = U[i][0] * Math.PI * 2;
        const breathe = Math.sin(t * 0.25 + phase * 0.5) * 3;
        const ang = Math.atan2(positions[i].y - cy, positions[i].x - cx);
        return [Math.cos(ang) * breathe, Math.sin(ang) * breathe];
      };
      return { positions, k: 3, seed: 13, motion };
    },
    places() {
      const cells = [...placesList.querySelectorAll('.place')].map(b => b.getBoundingClientRect());
      const groups = U.map((_, i) => i % cells.length);
      const positions = U.map(([u, v], i) => {
        const c = cells[groups[i]];
        const r = Math.sqrt(u) * Math.min(c.width, c.height) * 0.34, a = v * Math.PI * 2;
        return { x: c.left + c.width / 2 + Math.cos(a) * r, y: c.top + c.height * 0.44 + Math.sin(a) * r };
      });
      return { positions, groups, k: 2, cross: 8, seed: 14 };
    }
  };

  const PLACES_DIM = 0;      // no network behind the four photo plates. Higher = it shows through

  const use = (name, seconds) => {
    shape = name;
    placesList.classList.toggle('is-on', name === 'places');
    placesList.inert = name !== 'places';
    field.setDim(name === 'places' ? PLACES_DIM : FIELD_BRIGHT);
    field.setLook(true, NODE_SIZE);                  // the strong network of the starting page, in every shape
    field.setSphereAlpha(1);
    field.morphTo({ ...shapes[name](), seconds });
  };

  // observe the places beat (it's a separate beat with its own data-shape)
  const io = new IntersectionObserver(entries => {
    if (!active || sceneOpen) return;
    for (const e of entries) {
      if (e.isIntersecting && e.target.dataset.shape && e.target.dataset.shape !== shape) {
        use(e.target.dataset.shape);
      }
    }
  }, { root: scroll, rootMargin: '-45% 0px -45% 0px' });
  beats.forEach(b => { if (b.dataset.shape !== 'drift') io.observe(b); });

  // within the consolidated narrative beat, scroll position determines shape
  // the [data-morph] HRs are boundary markers: once scrolled past one, its shape activates
  // FIX 2026-12-22 (places never appeared after "Inspect four habitats"):
  //   this handler only knows the three narrative markers, so below them it always
  //   resolved to 'web'. The button calls use('places') and then smooth-scrolls down;
  //   the first scroll frame landed here and called use('web'), which removed .is-on,
  //   set inert back to true and the field back to FIELD_BRIGHT (0.95). Returning from
  //   a scene hit the same path (use('places'), then the scrollTop jump).
  //   Now, once 'places' is on, only scrolling UP past the top of the places beat
  //   hands the field back to the narrative shapes.
  let scrollTicking = false;
  let lastTop = 0;
  const checkMorph = () => {
    const top = scroll.scrollTop;
    const goingUp = top < lastTop;
    lastTop = top;                                   // kept current even while inactive
    if (!active || sceneOpen) return;
    const trigger = top + scroll.clientHeight * 0.38;
    if (shape === 'places' && (!goingUp || placesBeat.offsetTop <= trigger)) return;
    let next = 'drift';
    for (const el of morphPts) {
      if (el.offsetTop <= trigger) next = el.dataset.morph;
    }
    if (next && next !== shape) use(next);
  };
  scroll.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => { scrollTicking = false; checkMorph(); });
  }, { passive: true });

  document.addEventListener('realm', e => {
    if (e.detail.name === 'microbes') {
      active = true;
      field.setDim(FIELD_BRIGHT);
      use('walls');
    } else if (active) {
      active = false;
      shape = null;
      placesList.classList.remove('is-on');
      placesList.inert = true;
      field.setLook(false);
      field.morphHome();
      field.setSphereAlpha(1);
    }
  });

  // "Making-with": the four places appear, the web gathers into them
  button.addEventListener('click', () => {
    placesBeat.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    use('places');
    requestAnimationFrame(() => {
      scroll.scrollTo({ top: placesBeat.offsetTop, behavior: field.reduced ? 'auto' : 'smooth' });
      setTimeout(() => placesList.querySelector('.place')?.focus({ preventScroll: true }), field.reduced ? 50 : 900);
    });
  });

  // a place scene opens (the place links are plain #microbes/<place> links) or closes
  document.addEventListener('place', e => {
    if (e.detail.realm !== 'microbes') return;     // stage 8: the past realm has a scene too (#past/travel)
    const name = e.detail.name;
    if (name) {
      sceneOpen = true;
      lastPlace = name;
      placesList.classList.remove('is-on');
      placesList.inert = true;
      return;
    }
    if (!sceneOpen) return;
    sceneOpen = false;
    if (!active) return;                    // left for HOME: the realm handler already sent the field home
    placesBeat.hidden = false;              // e.g. arrived by a shared link, before "Making-with" was pressed
    button.setAttribute('aria-expanded', 'true');
    shape = null;
    use('places');
    scroll.scrollTop = placesBeat.offsetTop;
    const back = placesList.querySelector(`[data-place="${lastPlace}"]`);
    setTimeout(() => back?.focus({ preventScroll: true }), 50);
  });

  // after a resize the shapes are re-measured; the nodes simply follow
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (active && shape && !sceneOpen) field.morphTo({ ...shapes[shape](), seconds: 0 }); }, 150);
  });
}
