/* ==========================================================================
   Stage 5: the four places (Ocean · Soil · Human · Cave & deep rock)
   --------------------------------------------------------------------------
   PURPOSE
     Each place link in Microbes opens a full-screen scene: one photo, one
     moving layer, one short story and one small-fact card (brief §2;
     PLAN §2 "calm places"). The moving layer is the same field again, in a
     new shape, so there is still one living thing on the page:
       ocean  photo: coastal forest  dense connected pelagic network with
              ocean-forst.jpg        organic wave drift over the water
       soil   photo: forest floor    the network draws into a seed, then roots
              soil-forest.jpg        grow out of it with microbes along them
       human  photo: human-foto.jpg  cluster mesh; the four topics (Overview,
                                     Immunity, Digestion, Health & Disease)
                                     morph it and swap the fact card
       cave   photo: rock surface    the field falls away (the plunge), four small
              cave-rock.jpg          groups joined by cracks rise into view, text glows in
     Photo paths live in index.html (.backdrop__img) and, for the four-place
     tiles, in base.css (.place::after; Human tile = human-group.jpg).
     Sources and rights: CREDITS.md.
   ROUTES
     #microbes/<place>. nav.js sends a "place" event (a name, or null).
   PHOTOS
     Loaded when the four places appear or a scene opens, not at start.
   REDUCED MOTION
     No waves, turning, growth or plunge: each shape appears still and the
     text fades in.
   NOTE
     All shapes are schematic and labelled so on the page. They carry no data.
   ========================================================================== */

import { clamp, lerp, mulberry32 } from '../lib/motion.js';

const WIDE_MIN = 900;      // px; must match the 900px breakpoint in base.css and scenes.css
const TAU = Math.PI * 2;

// field brightness per scene. Lower = the photo shows more and the lines less
// 2026-12-22: soil 0.95 -> 1 and cave 0.8 -> 1 (the lines read too faint on the dark photos)
const SCENE_DIM = { ocean: 1, soil: 1, human: 1, cave: 1 };

// Every habitat is drawn like the starting page (Theda, 2026-12-31): fine points, thin
// see-through filaments, no glow. Line strength and thickness: CRISP in field.js.
const POINT_MAX = 2.5;     // px, the largest point. The smallest is 1.5 (CRISP.pointMin)

const SOIL_FILL = 0.94;    // the root system is scaled to fill this share of the picture area. Higher = bigger, closer to its edges
const FIT_MAX   = 1.6;     // never enlarge a shape more than this. Shapes are never shrunk
const HUMAN_FILL = 0.56;   // the human network fills this share of the picture area (about 0.4 before). Higher = closer to the topic buttons

// CAVE: four small groups held in the rock, joined by thin cracks. Places are shares of the picture area
const CAVE_GROUPS = [
  { x: 0.24, y: 0.20, tilt: 0.5 },
  { x: 0.70, y: 0.36, tilt: -0.4 },
  { x: 0.34, y: 0.64, tilt: 0.3 },
  { x: 0.76, y: 0.84, tilt: -0.6 }
];
const CAVE_SHARE  = 0.60;  // share of all nodes that sit in the groups; the rest mark the cracks
const CAVE_R      = 40;    // px, size of a group (follows the screen). Higher = looser groups
const CAVE_JAG    = 0.05;  // how jagged the cracks are (share of their length). 0 = straight

const GATHER_S = 0.9;      // s: the network draws into a seed before the roots grow (soil)
const GROW_S   = 3.6;      // s: the roots grow out. Higher = slower growth
const FALL_S   = 1.1;      // s: the field falls away past the screen (cave)
const RISE_S   = 3.4;      // s: the partner groups rise into view (cave)

// the picture area: right part on wide screens, top part on narrow ones
const area = () => innerWidth > WIDE_MIN
  ? { x: innerWidth * 0.48, y: innerHeight * 0.16, w: innerWidth * 0.44, h: innerHeight * 0.74 }      // below the Home plate
  : { x: innerWidth * 0.05, y: innerHeight * 0.10, w: innerWidth * 0.90, h: innerHeight * 0.41 };

// sizes in px follow the screen a little
const scale = () => clamp(Math.min(innerWidth, innerHeight) / 800, 0.6, 1.3);

// a finished shape, scaled uniformly about its own centre and centred in the
// picture area so it fills `fill` of it (factor between 1 and FIT_MAX). Only
// positions change: node order, links and delays stay exactly as built.
const fitToArea = (pts, A, fill) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const k  = clamp(Math.min((A.w * fill) / Math.max(1, x1 - x0), (A.h * fill) / Math.max(1, y1 - y0)), 1, FIT_MAX);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const tx = A.x + A.w / 2, ty = A.y + A.h / 2;
  return p => ({ x: tx + (p.x - cx) * k, y: ty + (p.y - cy) * k });
};

// ---- OCEAN: broad pelagic mesh covering most of the stage ------------------
function ocean(n) {
  const A = area(), S = scale(), rand = mulberry32(19);
  const cx = A.x + A.w * 0.50, cy = A.y + A.h * 0.46;
  const rx = A.w * 0.52, ry = A.h * 0.48;
  const positions = [], delays = [];

  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(rand()), a = rand() * TAU;
    positions.push({ x: cx + Math.cos(a) * r * rx, y: cy + Math.sin(a) * r * ry });
    delays.push(clamp(0.20 + r * 0.50));
  }

  // gentle omnidirectional drift — each node has its own slow orbit
  const phase = positions.map(() => rand() * TAU);
  const freq  = positions.map(() => 0.12 + rand() * 0.18);
  const amp   = positions.map((_, i) => (4 + 7 * (i / n)) * S);

  const motion = (i, t) => {
    const p = phase[i], f = freq[i], a = amp[i];
    return [Math.sin(t * f + p) * a, Math.cos(t * f * 0.7 + p * 1.3) * a * 0.8];
  };

  // one quiet green patch: the nodes nearest to a spot in the upper right
  const spot = { x: cx + rx * 0.35, y: cy - ry * 0.25 };
  const near = positions.map((p, i) => [Math.hypot(p.x - spot.x, p.y - spot.y), i]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(n * 0.16)).map(q => q[1]);
  const accent = positions.map((_, i) => near.includes(i));

  return { positions, delays, motion, accent, k: 6, seed: 15 };
}

// ---- SOIL: a seed, a short stem, roots, and microbes along the roots ---------
function soil(n) {
  const A = area(), S = scale(), rand = mulberry32(31);
  const ground = A.y + A.h * 0.30;
  const seed = { x: A.x + A.w * 0.40, y: ground };

  // 1. root skeleton: a main root, four side roots, two finer roots off each
  const branches = [];
  const grow = (start, ang, len, depth, parent, at) => {
    const steps = 12, seg = len / steps, pts = [start], angs = [ang];
    let a = ang, p = start;
    for (let s = 1; s <= steps; s++) {
      a += (rand() - 0.5) * 0.32;
      a += (Math.PI / 2 - a) * 0.10;                   // roots lean back towards "down"
      p = { x: p.x + Math.cos(a) * seg, y: p.y + Math.sin(a) * seg };
      pts.push(p); angs.push(a);
    }
    const id = branches.push({ pts, seg, len, depth, parent, at, from: 0 }) - 1;
    if (parent >= 0) branches[id].from = branches[parent].from + at * branches[parent].seg;
    if (depth < 2) {
      const kids = depth === 0 ? 4 : 2;
      for (let k = 0; k < kids; k++) {
        const idx = Math.round(steps * (0.18 + 0.7 * (k + 0.3 + rand() * 0.4) / kids));
        const side = k % 2 ? 1 : -1;
        grow(pts[idx], angs[idx] + side * (0.75 + rand() * 0.45), len * (0.48 + rand() * 0.14), depth + 1, id, idx);
      }
    }
  };
  grow(seed, Math.PI / 2, A.h * 0.58, 0, -1, 0);

  // 2. nodes evenly along the roots: about half of all nodes
  const total = branches.reduce((s, b) => s + b.len, 0);
  const gap = total / (n * 0.5);
  const positions = [], edges = [], dist = [], onBranch = [];
  const pointAt = (b, s) => {
    const k = Math.min(b.pts.length - 2, Math.floor(s / b.seg)), f = s / b.seg - k;
    return { x: b.pts[k].x + (b.pts[k + 1].x - b.pts[k].x) * f, y: b.pts[k].y + (b.pts[k + 1].y - b.pts[k].y) * f };
  };
  branches.forEach(b => {
    const list = [], m = Math.max(1, Math.round(b.len / gap));
    for (let k = b.parent < 0 ? 0 : 1; k <= m; k++) {
      const s = (k / m) * b.len, i = positions.length;
      positions.push(pointAt(b, s));
      dist.push(b.from + s);
      if (list.length) edges.push([list[list.length - 1].i, i, b.depth === 0 ? 'ring' : 'web']);
      else if (b.parent >= 0) {                         // join the parent root where this one branches off
        const at = b.at * branches[b.parent].seg;
        const join = onBranch[b.parent].reduce((best, q) => (Math.abs(q.s - at) < Math.abs(best.s - at) ? q : best));
        edges.push([join.i, i, 'web']);
      }
      list.push({ i, s });
    }
    onBranch.push(list);
  });
  const R = positions.length;
  const maxDist = Math.max(...dist);

  // 3. a short stem above the seed: the plant
  const stem = Math.max(4, Math.round(n * 0.08));
  for (let k = 0; k < stem; k++) {
    const u = (k + 1) / stem, i = positions.length;
    positions.push({ x: seed.x + Math.sin(u * 2.2) * A.w * 0.035, y: ground - u * A.h * 0.2 });
    edges.push([k === 0 ? 0 : i - 1, i, 'ring']);
  }

  // 4. microbes along the roots (the rhizosphere), each tied to its root
  const delays = dist.map(d => clamp(d / (maxDist * 1.1)));
  for (let k = 0; k < stem; k++) delays.push(((k + 1) / stem) * 0.25);
  while (positions.length < n) {
    const host = 1 + Math.floor(rand() * (R - 1));
    const a = rand() * TAU, d = (6 + rand() * 9) * S, i = positions.length;
    positions.push({ x: positions[host].x + Math.cos(a) * d, y: positions[host].y + Math.sin(a) * d });
    edges.push([host, i, 'tie']);
    delays.push(clamp(delays[host] + 0.12));
  }

  // safety: never more shapes than nodes (only possible on very small node counts)
  const keep = ([i, j]) => i < n && j < n;
  // 2026-12-22: the same root system, scaled up to fill the picture area (SOIL_FILL)
  const shown = positions.slice(0, n);
  const fit   = fitToArea(shown, A, SOIL_FILL);
  const accent = shown.map((_, i) => i >= R + stem);     // the microbes along the roots are green
  return { positions: shown.map(fit), edges: edges.filter(keep), delays: delays.slice(0, n), accent, seed: fit(seed) };
}

// ---- HUMAN: scientific cluster-mesh (health & disease, worldwide gut) ------
// Four overlapping functional clusters whose weights shift per topic.
const HUMAN_TOPICS = {
  overview: {
    cl: [
      { cx:  0.00, cy:  0.10, rx: 0.38, ry: 0.32, w: 0.42 },
      { cx: -0.30, cy: -0.24, rx: 0.22, ry: 0.20, w: 0.20 },
      { cx:  0.28, cy: -0.22, rx: 0.20, ry: 0.18, w: 0.20 },
      { cx:  0.06, cy: -0.08, rx: 0.30, ry: 0.26, w: 0.18 },
    ], k: 5, cross: 0.3
  },
  immunity: {
    cl: [
      { cx:  0.04, cy:  0.12, rx: 0.28, ry: 0.24, w: 0.22 },
      { cx: -0.14, cy: -0.10, rx: 0.40, ry: 0.36, w: 0.48 },
      { cx:  0.30, cy: -0.20, rx: 0.16, ry: 0.14, w: 0.14 },
      { cx:  0.08, cy: -0.04, rx: 0.24, ry: 0.22, w: 0.16 },
    ], k: 5, cross: 0.25
  },
  digestion: {
    cl: [
      { cx:  0.00, cy:  0.16, rx: 0.44, ry: 0.36, w: 0.52 },
      { cx: -0.28, cy: -0.26, rx: 0.18, ry: 0.16, w: 0.16 },
      { cx:  0.26, cy: -0.24, rx: 0.16, ry: 0.14, w: 0.16 },
      { cx:  0.04, cy: -0.10, rx: 0.24, ry: 0.20, w: 0.16 },
    ], k: 6, cross: 0.2
  },
  health: {
    cl: [
      { cx:  0.00, cy:  0.08, rx: 0.32, ry: 0.28, w: 0.24 },
      { cx: -0.26, cy: -0.20, rx: 0.24, ry: 0.22, w: 0.20 },
      { cx:  0.24, cy: -0.18, rx: 0.22, ry: 0.20, w: 0.18 },
      { cx:  0.02, cy: -0.02, rx: 0.42, ry: 0.38, w: 0.38 },
    ], k: 4, cross: 0.4
  },
};

function human(n, topic) {
  const A = area(), S = scale(), rand = mulberry32(51);
  const cx = A.x + A.w * 0.50, cy = A.y + A.h * 0.46;
  const rx = A.w * 0.46, ry = A.h * 0.42;

  const preset = HUMAN_TOPICS[topic] || HUMAN_TOPICS.overview;
  const clusters = preset.cl;

  const positions = [], delays = [], groups = [];
  for (let i = 0; i < n; i++) {
    let pick = rand(), g = 0;
    for (let acc = 0; g < clusters.length - 1; g++) {
      acc += clusters[g].w;
      if (pick < acc) break;
    }
    groups.push(g);
    const cl = clusters[g];
    const r = Math.sqrt(rand()), a = rand() * TAU;
    positions.push({
      x: cx + (cl.cx + Math.cos(a) * r * cl.rx) * rx,
      y: cy + (cl.cy + Math.sin(a) * r * cl.ry) * ry
    });
    delays.push(clamp(0.20 + r * 0.50));
  }

  const phase = positions.map(() => rand() * TAU);
  const freq  = positions.map(() => 0.12 + rand() * 0.15);
  const amp   = positions.map((_, i) => (3 + 5 * (i / n)) * S);

  const motion = (i, t) => {
    const p = phase[i], f = freq[i], a = amp[i];
    return [Math.sin(t * f + p) * a, Math.cos(t * f * 0.7 + p * 1.3) * a * 0.7];
  };

  const fit = fitToArea(positions, A, innerWidth > WIDE_MIN ? HUMAN_FILL : 0.86);      // narrow screens have no buttons around it
  return { positions: positions.map(fit), delays, motion, k: preset.k, seed: 51, groups, cross: preset.cross };
}

// ---- CAVE & DEEP ROCK: a few small groups in the rock, joined by thin cracks ---
function cave(n) {
  const A = area(), S = scale(), rand = mulberry32(61);
  const at = (u, v) => ({ x: A.x + u * A.w, y: A.y + v * A.h });
  const positions = [], edges = [], delays = [], accent = [];
  const add = (p, delay, green = false) => { positions.push(p); delays.push(delay); accent.push(green); return positions.length - 1; };

  // 1. the groups: a flat, tilted cluster each; every node is tied to its two nearest neighbours
  const G = CAVE_GROUPS.length, size = Math.floor((n * CAVE_SHARE) / G), R = CAVE_R * S;
  const hubs = CAVE_GROUPS.map((g, b) => {
    const c = at(g.x, g.y), first = positions.length;
    for (let k = 0; k < size; k++) {
      const r = R * Math.sqrt(k / size), a = k * 2.4 + rand() * 0.5;      // a sunflower pattern: even, never in a row
      const u = Math.cos(a) * r * 1.4, v = Math.sin(a) * r * 0.7;
      const i = add({ x: c.x + u * Math.cos(g.tilt) - v * Math.sin(g.tilt), y: c.y + u * Math.sin(g.tilt) + v * Math.cos(g.tilt) }, (b / G) * 0.5, k < 3);
      const near = [];
      for (let j = first; j < i; j++) near.push([Math.hypot(positions[j].x - positions[i].x, positions[j].y - positions[i].y), j]);
      near.sort((p, q) => p[0] - q[0]).slice(0, 2).forEach(([, j]) => edges.push([j, i, 'tie']));
    }
    return first;                                          // the node in the middle
  });

  // 2. the cracks: from group to group, and out to both ends of the rock
  const cracks = [
    { from: hubs[0], to: hubs[1] }, { from: hubs[1], to: hubs[2] }, { from: hubs[2], to: hubs[3] },
    { from: hubs[0], end: at(0.02, 0.02) }, { from: hubs[3], end: at(0.98, 0.99) }
  ].map(c => {
    const p = positions[c.from], q = c.end || positions[c.to];
    return { ...c, p, q, len: Math.hypot(q.x - p.x, q.y - p.y) };
  });
  const total = cracks.reduce((s, c) => s + c.len, 0);
  let left = n - positions.length, rest = total;
  cracks.forEach((c, k) => {
    const m = k === cracks.length - 1 ? left : Math.min(left, Math.round((left * c.len) / rest));
    left -= m; rest -= c.len;
    let last = c.from;
    for (let s = 1; s <= m; s++) {
      const t = c.end ? s / m : s / (m + 1);               // an outer crack ends on its own last point
      const off = (s % 2 ? 1 : -1) * (0.4 + rand() * 0.6) * CAVE_JAG * c.len;
      const i = add({ x: lerp(c.p.x, c.q.x, t) - ((c.q.y - c.p.y) / c.len) * off, y: lerp(c.p.y, c.q.y, t) + ((c.q.x - c.p.x) / c.len) * off }, 0.55 + rand() * 0.2);
      edges.push([last, i, 'tie']);
      last = i;
    }
    if (!c.end) edges.push([last, c.to, 'tie']);
  });
  return { positions, edges, delays, accent };
}

const BUILD = { ocean, soil, human, cave };

export function initPlaces(field) {
  const realm  = document.querySelector('.realm--microbes');
  const story  = realm.querySelector('.realm__scroll');
  const scenes = new Map([...realm.querySelectorAll('.scene')].map(s => [s.dataset.place, s]));
  const photos = [...document.querySelectorAll('.backdrop__img')].filter(i => scenes.has(i.dataset.place));   // not the past realm's photo
  const n      = field.nodeCount;

  let open   = null;
  let topic  = 'overview';   // HUMAN: the topic shown, so a resize keeps its layout
  let before = null;         // field brightness and sphere before a scene took over
  let timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const stop  = () => { timers.forEach(clearTimeout); timers = []; };

  // photos load on demand: data-srcset becomes real only now
  const load = img => {
    if (img.getAttribute('src')) return;
    img.sizes  = '(min-width: 901px) 58vw, 100vw';
    img.srcset = img.dataset.srcset;
    img.src    = img.dataset.src;
  };
  realm.querySelector('.makewith')?.addEventListener('click', () => photos.forEach(load));

  // HUMAN: topic switcher — rail buttons, stage buttons, factcard + network morph
  const humanScene = scenes.get('human');
  const topicBtns   = [...humanScene.querySelectorAll('[data-topic-btn]')];
  const topicPanels = [...humanScene.querySelectorAll('[data-topic]')];
  const stageBtns   = [...humanScene.querySelectorAll('[data-stage-topic]')];
  const switchTopic = (key, morph) => {
    topic = key;
    topicBtns.forEach(b => b.classList.toggle('is-active', b.dataset.topicBtn === key));
    stageBtns.forEach(b => b.classList.toggle('is-active', b.dataset.stageTopic === key));
    topicPanels.forEach(p => { p.hidden = p.dataset.topic !== key; });
    if (morph !== false && open === 'human') {
      const s = human(n, key);
      field.morphTo({ ...s, seconds: 1.6 });
    }
  };
  // the facts are longer than the screen on small windows: bring the card into view
  const pickTopic = key => {
    switchTopic(key);
    humanScene.querySelector('.factcard').scrollIntoView({ behavior: field.reduced ? 'auto' : 'smooth', block: 'nearest' });
  };
  topicBtns.forEach(b => b.addEventListener('click', () => pickTopic(b.dataset.topicBtn)));
  stageBtns.forEach(b => b.addEventListener('click', () => pickTopic(b.dataset.stageTopic)));

  // the field takes the scene's shape; `first` plays the entrance (growth, plunge)
  const shape = (name, first) => {
    stop();
    const s = name === 'human' ? human(n, topic) : BUILD[name](n);
    if (!first || field.reduced) { field.morphTo({ ...s, seconds: 0 }); return; }

    if (name === 'soil') {                             // draw into the seed, then grow
      const r = mulberry32(7);
      field.morphTo({
        positions: s.positions.map(() => ({ x: s.seed.x + (r() - 0.5) * 12, y: s.seed.y + (r() - 0.5) * 12 })),
        edges: [], seconds: GATHER_S
      });
      later(GATHER_S * 1000, () => field.morphTo({ ...s, seconds: GROW_S }));
    } else if (name === 'cave') {                      // the plunge: everything rushes up past us
      const h = innerHeight;
      field.morphTo({
        positions: field.positionsOnScreen().map(p => ({ x: p.x, y: p.y - h * 1.3 })),
        edges: 'keep', seconds: FALL_S
      });
      later(FALL_S * 1000, () => {                     // deep down: groups rise into view from below
        field.morphTo({ positions: s.positions.map(p => ({ x: p.x, y: p.y + h * 1.1 })), edges: s.edges, seconds: 0, jump: true });
        field.morphTo({ ...s, edges: 'keep', seconds: RISE_S });
      });
    } else {
      field.morphTo({ ...s, seconds: name === 'ocean' ? 2.8 : 2.4 });
    }
  };

  const openScene = name => {
    const scene = scenes.get(name);
    if (!scene) return;
    if (!before) before = { dim: field.camTo.dim, sphere: field.sphereTo };
    open = name;
    realm.classList.add('has-scene');
    document.body.dataset.scene = name;
    story.inert = true;
    scenes.forEach((s, k) => { s.inert = k !== name; s.classList.toggle('is-open', k === name); });
    scene.querySelector('.scene__scroll').scrollTop = 0;
    photos.forEach(img => {
      const on = img.dataset.place === name;
      if (on) load(img);
      img.classList.toggle('is-on', on && !img.dataset.plate);
    });
    if (name === 'human') switchTopic('overview', false);
    field.setLook(false);                              // each place keeps its own drawing
    field.setCrisp(true, POINT_MAX);
    field.setDim(SCENE_DIM[name]);
    shape(name, true);
    if (!field.reduced) {
      scene.classList.add('is-entering');
      later(1700, () => scene.classList.remove('is-entering'));
    }
    later(field.reduced ? 50 : 500, () => scene.querySelector('[data-focus]')?.focus({ preventScroll: true }));
  };

  const closeScene = () => {
    stop();
    if (!open) return;
    scenes.forEach(s => { s.inert = true; s.classList.remove('is-open'); });
    realm.classList.remove('has-scene');
    delete document.body.dataset.scene;
    story.inert = false;
    photos.forEach(img => img.classList.remove('is-on'));
    field.setCrisp(false);
    if (before && document.body.dataset.realm === 'microbes') {   // going HOME: nav and microbes.js reset the field
      field.setDim(before.dim);
      field.setSphereAlpha(before.sphere);
    }
    before = null;
    open = null;
  };

  document.addEventListener('place', e => {
    // leaving Microbes closes the scene too; before 2026-12-31 its photo stayed on behind the next page
    if (e.detail.realm === 'microbes' && e.detail.name) openScene(e.detail.name); else closeScene();
  });

  // after a resize the shape is re-measured and the nodes follow (no entrance again)
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (open) shape(open, false); }, 150);
  });
}
