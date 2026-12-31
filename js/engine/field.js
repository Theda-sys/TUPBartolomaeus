import { clamp, lerp, mulberry32 } from '../lib/motion.js';

const BONE = [247, 245, 240];
const AMBER = [217, 119, 36];       // active state only
const TAU = Math.PI * 2;
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/* the soft Ocean look other pages borrow (setLook): see-through balls, strong lines */
const LOOK = { lineAlpha: 0.55, lineWidth: 1, soft: 0.35 };
const OCEAN = [107, 184, 166];      // active filaments on HOME (#6BB8A6)
const CRISP = { lineAlpha: 0.22, activeAlpha: 0.5, linePx: 0.6, pointMin: 1.5, pointMax: 2 };      // sediment core and habitats: fine points and filaments, no glow (setCrisp)
const COLONY_Z = [0.9, -0.8, 0.35, -0.45];       // depth of the colonies: 1 = near, -1 = far
const EDGE_W = { ring: 1, web: 1, tie: 1 };      // line thickness: Ocean's in every network (was 1.6 / 1 / 0.6)
const EDGE_A = { ring: 0.32, web: 0.20, tie: 0.14 };
const MORPH_SPREAD = 0.6;

/* HOME look (Theda, 2026-12-30: "stronger, bigger, nicer"). Only the starting
   page uses these; every other scene keeps its own drawing. Centre and radius
   are fractions of the screen: wide keeps clear of the headline and "Skip to
   news", narrow stays above the two hints. */
const HOME = {
  wide:   { cx: 0.67, cy: 0.44, rx: 0.15, ry: 0.29 },
  narrow: { cx: 0.50, cy: 0.33, rx: 0.38, ry: 0.17 },
  start:  0.95,         // 0 = nodes scattered at the edges, 1 = in their colonies
  introS: 2.5,          // s the colonies stay apart on arrival, before the round starts
  appear: 3.5,          // how briskly a node grows in while loading. Higher = faster
  pace:      0.55,      // speed of everything that drifts by itself. 1 = as before 2026-12-31
  lineAlpha: 0.20,      // fine, quiet filaments
  activeAlpha: 0.6,     // ocean-green filaments: pulses, waves, threads to the pointer
  linePx:    0.6,       // line thickness in px
  pointMin:  1.5,       // radius of the nodes in px, smallest
  pointMax:  2.5,       // and largest
  dotScale:  1,         // x the small dots. 1 = as in Ocean (was 1.6)
  ballScale: 1,         // x the big balls.  1 = as in Ocean
  reach:     0.17,      // longest link, x sqrt(screen area)
  extraLinks: 3,        // links per node on top of maxLinks: a dense mesh, like Ocean
  linkAge:   15,        // s a link lives on average, each its own span (was 26 for all). Lower = more re-wiring
  linkIn:    0.06,      // how fast a new link forms, and
  linkOut:   0.05,      // how fast an old one lets go (0.14 and 0.22 elsewhere). Lower = slower
  // movement
  breathS:   7,         // s per breath of the whole network
  breath:    0.045,     // how far it swells (share of its size)
  orbit:     8,         // px each node wanders around its place
  idleS:     13,         // s between the soft waves it sends out by itself
  // split and find each other: the network parts into colonies, which come back
  // one after another and tie new links (_cycle). Times in s, within one round.
  colonies:  4,
  round:     20,        // one full round
  splitAt:   8,         // whole until here, then the colonies part
  seekAt:    11.5,      // the first colony sets off
  seekStep:  1.2,       // the next one follows after this
  joinRate:  1.5,       // how briskly they part and return. Higher = faster
  pull:      1.4,       // x the normal pull towards a node's place. Higher = faster, bouncier
  tight:     0.6,       // colony size while apart (1 = as in the whole network)
  apart:     1.3,       // how far the colonies move out
  burst:     0.4,       // extra distance right after a click, fades within about 2 s
  // play: move over a node = it and its partners light up; click = a wave, and the
  // network bursts into its colonies, which then find each other again; drag a node = its partners follow, let go = it springs back
  // drop a node on another = the two are tied, glow, and stay tied through every split
  catchPx:   16,        // px of air between two nodes that still counts as a drop
  flashFade: 0.8,       // glow after connecting. Lower = glows longer
  // preview while a plate at the bottom right is hovered or focused (setPreview)
  gather:    0.24,      // Space: how far the network draws together. 0 = not at all, 1 = into one point
  layers:    0.6,       // Time: how far the nodes sink into flat layers. 1 = straight lines
  layerCount: 5,
  previewRate: 2.6,     // how fast it eases in and out. Higher = faster
  // pulses: faint lights that travel along the links
  pulseEvery: 1.4,      // s between two new pulses. Higher = calmer
  pulseMax:  4,         // at most this many at once
  pulseSpeed: 42,       // px per s
  pulseOn:   0.6,       // chance to run on along the next link
  // depth: each colony hangs at its own depth and drifts against the others
  drift:     16,        // px the slow drift moves the nearest nodes
  parallax:  22,        // px the mouse position moves them
  depthSize: 0.10,      // nearest nodes this share bigger, farthest smaller (the average stays Ocean's size)
  depthFade: 0.22,      // and brighter / fainter
  // the mouse, or a finger dragged across: nodes lean towards it and hold on by thin threads
  touchR:    190,       // px reach (x 1.35 while pressed)
  lean:      24,        // px a node leans over (x 1.7 while pressed)
  spring:    38,        // stiffness. Higher = quicker
  damping:   9,         // Lower = swings longer
  threads:   5,         // threads to the pointer
  waveSpeed: 420,       // px per s
  waveS:     1.9,       // s a wave lasts
  wavePush:  44         // how hard a wave moves the nodes
};

// px = drawing resolution
function makeSphereSprite(radius, px = 1) {
  const r = Math.ceil(radius);
  const pad = 2;
  const size = (r + pad) * 2;
  const c = document.createElement('canvas');
  c.width = size * px;
  c.height = size * px;
  const g = c.getContext('2d');
  g.scale(px, px);
  const cx = size / 2;
  const cy = size / 2;

  const grad = g.createRadialGradient(cx - r * 0.32, cy - r * 0.32, r * 0.1, cx, cy, r);
  grad.addColorStop(0, rgba(BONE, 0.92));
  grad.addColorStop(0.55, rgba(BONE, 0.52));
  grad.addColorStop(1, rgba(BONE, 0.16));

  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fillStyle = grad;
  g.fill();

  g.strokeStyle = rgba(BONE, 0.35);
  g.lineWidth = 0.7;
  g.stroke();
  return { canvas: c, half: size / 2, size };
}

export class Field {
  constructor(canvas, { reducedMotion = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.reduced = reducedMotion;

    this.mode = 'home';
    this.convergence = this.reduced ? 1 : HOME.start;        // in place from the first frame, so nothing jumps after loading
    this.targetConvergence = this.convergence;
    this._home = true;
    this._autoConverge = false;

    this.pointer = { x: -9999, y: -9999, active: false, over: false };
    this._hover = -1;           // node under the mouse (HOME)
    this._grab = -1;            // node being dragged (HOME)
    this._target = -1;          // node the dragged one would be tied to on release
    this._press = null;
    this._waves = [];
    this._pulses = [];
    this._pulseTimer = 0;
    this._bridges = new Map();  // live threads between colonies near the pointer, key -> { i, j, s }
    this._tip = { x: 0, y: 0 };                        // where the threads end
    this._cam = { x: 0, y: 0 };                        // eased mouse position, for the parallax
    this._touching = false;     // a finger is down on HOME
    this._idle = 0;
    this._clock = HOME.splitAt;                        // a visit starts with the colonies apart
    this._hold = HOME.introS;
    this._burst = 0;
    this._round = 0;
    this._join = new Array(HOME.colonies).fill(0);     // per colony: 0 = apart, 1 = part of the whole
    this._met = new Array(HOME.colonies).fill(false);
    this._interactive = false;

    this.nodes = [];
    this.links = new Map();
    this._edges = [];
    this._edgeMode = 'auto';
    this.sprites = new Map();
    this._homeOn = true;        // the loading page draws the HOME network too (Theda, 2026-12-31)
    this._homeMix = 1;          // 0 = plain look, 1 = HOME look; eased

    this._lookTarget = 0;       // 1 = another page borrows the HOME look (setLook); eased
    this._look = 0;
    this._lookSizeTarget = 1;   // size of the nodes while borrowed: smaller where a shape is tightly packed
    this._lookSize = 1;

    this._crispTarget = 0;      // 1 = fine points and filaments, no glow (setCrisp); eased
    this._crisp = 0;
    this._crispMax = CRISP.pointMax;
    this._activeGroup = -1;     // group of the current shape drawn in ocean green; -1 = none

    this._morph = null;
    this._dimTarget = 1;
    this._sphereTarget = 1;
    this._sphereCurrent = 1;
    this._fill = 0;
    // scene emphasis (2026-12-22, Soil + Cave). 1 = as designed: every other scene
    // stays at 1, so its drawing is unchanged. Eased like the sphere alpha.
    this._contrastTarget = 1;   // multiplies edge alpha (capped at 1)
    this._contrast = 1;
    this._dotScaleTarget = 1;   // multiplies the drawn radius of the small dots (not the spheres)
    this._dotScale = 1;
    this._sphereDotsTarget = 0; // 1 = a sphere node whose sprite is faded out is drawn as a small dot,
    this._sphereDots = 0;       //     so its links do not end in empty space (Soil, Cave)

    this.time = 0;
    this._preview = null;       // 'gather', 'layers' or null
    this._gather = 0;           // both eased, 0 to 1
    this._layers = 0;
    this.calm = 0;              // slower clock for the drift on HOME (HOME.pace)
    this.raf = 0;
    this.last = performance.now();
    this._linkTimer = 0;
    this._frameCounter = 0;
    this._growResolve = null;

    this.resize();
    this.seed();
    this._bindEvents();
    canvas.style.transition = 'opacity 600ms ease';
  }

  get nodeCount() { return this.nodes.length; }
  get camTo() { return { dim: this._dimTarget }; }
  get sphereTo() { return this._sphereTarget; }

  _bindEvents() {
    addEventListener('resize', () => this.resize(), { passive: true });
    addEventListener('pointermove', e => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = e.pointerType === 'mouse' || this._touching;     // touch only while a finger drags across HOME
      this.pointer.over = e.pointerType === 'mouse' && e.target === this.canvas;    // not over a link or the open panel
      if (this._press && Math.hypot(e.clientX - this._press.x, e.clientY - this._press.y) > 6) this._press.moved = true;
    }, { passive: true });

    /* HOME play. The canvas only gets presses that no link, button or text took. */
    this.canvas.addEventListener('mousedown', e => { if (this._playable()) e.preventDefault(); });   // no text selection while dragging
    this.canvas.addEventListener('pointerdown', e => {
      if (!this._playable() || !e.isPrimary || e.button !== 0) return;
      this._press = { x: e.clientX, y: e.clientY, moved: false };
      if (e.pointerType !== 'mouse') {                     // touch: tap for a wave, drag to attract; quick swipes stay navigation
        this._touching = true;
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        return;
      }
      this._grab = this._nodeAt(e.clientX, e.clientY);
      this.canvas.setPointerCapture(e.pointerId);
    });
    const lift = () => { if (this._touching) { this._touching = false; this.pointer.active = false; } };
    addEventListener('pointerup', lift);
    addEventListener('pointercancel', lift);
    this.canvas.addEventListener('pointerup', e => {
      const press = this._press, grabbed = this._grab, target = this._target;
      this._press = null;
      this._grab = -1;
      this._target = -1;
      if (!press || !this._playable()) return;
      if (!press.moved) {
        this._wave(e.clientX, e.clientY, 1);
        this._split();
      }
      else if (grabbed >= 0 && target >= 0) this._connect(grabbed, target);
      else if (grabbed >= 0) this._wave(e.clientX, e.clientY, 0.5);
    });
    this.canvas.addEventListener('pointercancel', () => { this._press = null; this._grab = -1; });
    document.documentElement.addEventListener('pointerleave', () => { this.pointer.active = false; }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.last = performance.now();
    });
  }

  _playable() { return this._interactive && this._home && this.mode === 'home' && !this.reduced; }

  _wave(x, y, power) {
    if (this._waves.length > 5) this._waves.shift();
    this._waves.push({ x, y, power, age: 0 });
  }

  // a click always splits, whatever the round is doing (it used to toggle, so a
  // click while apart pulled the colonies together). They return by themselves.
  _split() {
    this._clock = HOME.splitAt;
    this._hold = 0;
    this._join.fill(0);
    this._met.fill(false);
    this._burst = 1;
    for (const l of this.links.values()) {
      if (!l.made && this.nodes[l.i].colony !== this.nodes[l.j].colony) l.strength = Math.min(l.strength, 0.3);   // ties between colonies snap
    }
  }

  // tie two nodes by hand: the link is kept (made) and both ends flash
  _connect(i, j) {
    const a = Math.min(i, j), b = Math.max(i, j), key = `${a}:${b}`;
    const link = this.links.get(key) || { i: a, j: b, strength: 0.6, age: 0 };
    link.made = true;
    link.spark = 1;
    this.links.set(key, link);
    const A = this.nodes[a], B = this.nodes[b];
    A.flash = B.flash = 1;
    this._wave((A.x + B.x) / 2, (A.y + B.y) / 2, 0.5);
  }

  // drawn radius on HOME
  _homeR(n) { return n.radius * (n.isSphere ? HOME.ballScale : HOME.dotScale); }

  _nodeAt(x, y) {
    let best = -1, bestD = Infinity;
    this.nodes.forEach((n, i) => {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < Math.max(20, this._homeR(n) + 8) && d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  /* The round: whole -> split -> the colonies find each other -> whole. */
  _cycle(dt) {
    const C = HOME.colonies;
    if (this.reduced) { this._join.fill(1); return; }
    if (!this._homeOn || this.mode !== 'home' || this._grab >= 0 || this._fill < 1) return;      // waits while a node is held, or while loading
    this._burst *= Math.exp(-0.9 * dt);
    if (this._hold > 0) this._hold -= dt;
    else this._clock += dt;
    if (this._clock >= HOME.round) { this._clock -= HOME.round; this._round++; }
    const rate = 1 - Math.exp(-HOME.joinRate * dt);
    for (let c = 0; c < C; c++) {
      const turn = (c + this._round) % C;                                      // another colony goes first each round
      const whole = this._clock < HOME.splitAt || this._clock >= HOME.seekAt + turn * HOME.seekStep;
      this._join[c] += ((whole ? 1 : 0) - this._join[c]) * rate;
      if (!whole) this._met[c] = false;
      else if (!this._met[c] && this._join[c] > 0.8) {                         // arrived: a wave from where it docks
        this._met[c] = true;
        const own = this.nodes.filter(n => n.colony === c);
        if (turn > 0 && this._interactive && own.length) {
          this._wave(own.reduce((t, n) => t + n.x, 0) / own.length, own.reduce((t, n) => t + n.y, 0) / own.length, 0.55);
        }
      }
    }
  }

  // may these two be tied? Always within a colony, across only once both have come back
  _together(a, b, level) {
    return this._homeMix < 0.5 || a.colony === b.colony || Math.min(this._join[a.colony], this._join[b.colony]) > level;
  }

  /* Who is lit, who follows the dragged node, and where the waves are. */
  _play(dt) {
    const home = this._interactive && this._home && this.mode === 'home';
    if (!home) { this._grab = -1; this._press = null; }
    this._target = -1;
    if (this._grab >= 0 && this._press && this._press.moved) {
      const g = this.nodes[this._grab];
      let bestD = Infinity;
      this.nodes.forEach((n, i) => {
        if (i === this._grab) return;
        const d = Math.hypot(n.x - g.x, n.y - g.y);
        if (d < this._homeR(n) + this._homeR(g) + HOME.catchPx && d < bestD) { bestD = d; this._target = i; }
      });
    }
    this._hover = !home ? -1 : this._grab >= 0 ? this._grab
      : this.pointer.over ? this._nodeAt(this.pointer.x, this.pointer.y) : -1;
    const cursor = this._grab >= 0 ? 'grabbing' : this._hover >= 0 && !this.reduced ? 'grab' : '';
    if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor;

    const near = new Set(), second = new Set();
    if (this._hover >= 0) {
      for (const l of this.links.values()) {
        if (l.i === this._hover) near.add(l.j);
        else if (l.j === this._hover) near.add(l.i);
      }
      if (this._grab >= 0) {
        for (const l of this.links.values()) {
          if (near.has(l.i)) second.add(l.j);
          if (near.has(l.j)) second.add(l.i);
        }
      }
    }

    if (home && !this.reduced && this._waves.length === 0 && this.convergence > 0.8) {
      this._idle += dt;
      if (this._idle > HOME.idleS) {
        const hubs = this.nodes.filter(n => n.isSphere);
        const n = hubs[Math.floor(Math.random() * hubs.length)];
        if (n) this._wave(n.x, n.y, 0.4);
        this._idle = 0;
      }
    } else {
      this._idle = 0;
    }
    for (const w of this._waves) w.age += dt;
    this._waves = home ? this._waves.filter(w => w.age < HOME.waveS) : [];

    const ease = this.reduced ? 1 : 1 - Math.exp(-7 * dt);
    this.nodes.forEach((n, i) => {
      const hot = i === this._hover || i === this._target ? 1 : near.has(i) ? 0.6 : 0;
      n.hot += (hot - n.hot) * ease;
      n.follow = this._grab < 0 || i === this._grab || i === this._target ? 0 : near.has(i) ? 0.5 : second.has(i) ? 0.2 : 0;
      n.snap = n.follow || i === this._grab ? 1 : n.snap * Math.exp(-0.8 * dt);     // springy for a moment after letting go
      let wave = 0;
      n.wx = 0; n.wy = 0;
      for (const w of this._waves) {
        const dx = n.x - w.x, dy = n.y - w.y, d = Math.hypot(dx, dy) || 1;
        const off = (d - w.age * HOME.waveSpeed) / 60;
        const band = Math.exp(-off * off) * (1 - w.age / HOME.waveS) * w.power;
        wave = Math.max(wave, band);
        n.wx += (dx / d) * band * HOME.wavePush;
        n.wy += (dy / d) * band * HOME.wavePush;
      }
      n.flash *= Math.exp(-HOME.flashFade * dt);
      n.lit = Math.max(n.hot, wave, n.flash) * this._homeMix;
    });
  }

  /* Slow, layered depth on HOME: where each node hangs, and the drifting view. */
  _depth(dt) {
    const mix = this._homeMix, t = this.calm;
    const k = 1 - Math.exp(-1.6 * dt);
    const aim = this.pointer.active && !this.reduced && this.mode === 'home';
    this._cam.x += ((aim ? this.pointer.x / this.w - 0.5 : 0) - this._cam.x) * k;
    this._cam.y += ((aim ? this.pointer.y / this.h - 0.5 : 0) - this._cam.y) * k;
    for (const n of this.nodes) {
      const z = COLONY_Z[n.colony % COLONY_Z.length] * 0.6 + Math.sin(n.phase * 7.3) * 0.4;
      n.dz = (z + (this.reduced ? 0 : Math.sin(t * 0.23 + n.colony * 1.7) * 0.25)) * mix;
    }
    this._driftX = this.reduced ? 0 : (Math.sin(t * 0.13) * 0.7 + Math.sin(t * 0.057 + 1) * 0.3) * HOME.drift - this._cam.x * HOME.parallax * 2;
    this._driftY = this.reduced ? 0 : (Math.cos(t * 0.11) * 0.7 + Math.sin(t * 0.049 + 2) * 0.3) * HOME.drift * 0.7 - this._cam.y * HOME.parallax * 2;
  }

  // the bend of a link; on HOME it sways a little
  _bend(link) {
    return 0.1 + (this.reduced ? 0 : Math.sin(this.calm * 0.5 + link.i * 1.7 + link.j) * 0.05 * this._homeMix);
  }

  _pulse(dt) {
    if (this.reduced || this._homeMix < 0.5 || this.mode !== 'home' || this._fill < 1) { this._pulses.length = 0; return; }
    this._pulseTimer += dt;
    if (this._pulseTimer > HOME.pulseEvery) {
      this._pulseTimer = 0;
      const strong = [...this.links.values()].filter(l => l.strength > 0.7);
      if (strong.length && this._pulses.length < HOME.pulseMax) {
        const link = strong[Math.floor(Math.random() * strong.length)];
        this._pulses.push({ link, from: Math.random() < 0.5 ? link.i : link.j, t: 0, hops: 0 });
      }
    }
    this._pulses = this._pulses.filter(p => {
      const l = p.link;
      if (this.links.get(`${l.i}:${l.j}`) !== l || l.strength < 0.35) return false;      // its link let go
      const a = this.nodes[l.i], b = this.nodes[l.j];
      p.t += (HOME.pulseSpeed * dt) / Math.max(30, Math.hypot(a.x - b.x, a.y - b.y));
      if (p.t < 1) return true;
      const at = p.from === l.i ? l.j : l.i;
      this.nodes[at].flash = Math.max(this.nodes[at].flash, 0.16);                        // a soft blink on arrival
      const next = [...this.links.values()].filter(q => q !== l && q.strength > 0.6 && (q.i === at || q.j === at));
      if (!next.length || p.hops >= 4 || Math.random() > HOME.pulseOn) return false;
      p.link = next[Math.floor(Math.random() * next.length)];
      p.from = at;
      p.t = 0;
      p.hops++;
      return true;
    });
  }

  /* Threads from the nearest nodes to the pointer, and between neighbouring
     colonies around it. They ease in, and let go when the pointer leaves. */
  _threads(dt, on, reach) {
    const near = [];
    if (on) {
      this._tip.x = this.pointer.x;
      this._tip.y = this.pointer.y;
      this.nodes.forEach((n, i) => {
        const d = Math.hypot(n.x - this._tip.x, n.y - this._tip.y);
        if (d < reach * 1.3) near.push({ i, d });
      });
      near.sort((a, b) => a.d - b.d);
    }
    const ease = 1 - Math.exp(-4 * dt);
    const want = new Map(near.filter(q => q.d < reach).slice(0, HOME.threads).map(q => [q.i, 1 - (q.d / reach) ** 2]));
    this.nodes.forEach((n, i) => { n.thread += ((want.get(i) || 0) - n.thread) * ease; });

    const first = new Map();                               // the nearest node of each colony
    for (const q of near) if (!first.has(this.nodes[q.i].colony)) first.set(this.nodes[q.i].colony, q);
    const ends = [...first.values()], keep = new Set();
    for (let k = 1; k < ends.length; k++) {
      const i = Math.min(ends[0].i, ends[k].i), j = Math.max(ends[0].i, ends[k].i), key = `${i}:${j}`;
      if (this.links.has(key)) continue;
      keep.add(key);
      if (!this._bridges.has(key)) this._bridges.set(key, { i, j, s: 0 });
    }
    for (const [key, b] of this._bridges) {
      b.s += ((keep.has(key) ? 1 : 0) - b.s) * ease;
      if (b.s < 0.01 && !keep.has(key)) this._bridges.delete(key);
    }
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._layoutHome();
    if (this.reduced) this.links.clear();      // still picture: re-wired once in draw()
  }

  /* Resting places on HOME: the seeded cluster, stretched to the HOME ellipse,
     then pushed apart until spheres and dots have air around them. */
  _layoutHome() {
    if (!this.nodes.length) return;
    const H = this.w > 900 ? HOME.wide : HOME.narrow;
    const cx = H.cx * this.w, cy = H.cy * this.h;
    const rx = H.rx * this.w, ry = H.ry * this.h;
    const gap = Math.sqrt(this.w * this.h) * 0.035;
    const pts = this.nodes.map(n => ({
      x: cx + ((n.clusterX - 0.5) / 0.16) * rx,
      y: cy + ((n.clusterY - 0.5) / 0.136) * ry,
      r: this._homeR(n)
    }));
    for (let step = 0; step < 90; step++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const push = (a.r + b.r + gap - d) * 0.25;
          if (push <= 0) continue;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
      for (const p of pts) {
        const e = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
        if (e > 1) { p.x = cx + (p.x - cx) / e; p.y = cy + (p.y - cy) / e; }
      }
    }
    this.nodes.forEach((n, i) => {
      n.homeX = pts[i].x / this.w;
      n.homeY = pts[i].y / this.h;
    });
    // the layer each node sinks into while "Time travel" is previewed: by height, evenly filled
    const byY = pts.map((_, i) => i).sort((a, b) => pts[a].y - pts[b].y);
    byY.forEach((i, k) => {
      const layer = Math.floor((k * HOME.layerCount) / byY.length);
      this.nodes[i].layerY = H.cy + ((layer + 0.5) / HOME.layerCount - 0.5) * 2 * H.ry * 0.9;
    });

    // the same network split: sectors around the centre, each drawn together
    // and moved outwards. Sector 1 starts at 3 o'clock, so the colonies sit on
    // the diagonals, clear of "Skip to news".
    const angle = p => (Math.atan2((p.y - cy) / ry, (p.x - cx) / rx) + TAU) % TAU;
    const order = pts.map((_, i) => i).sort((a, b) => angle(pts[a]) - angle(pts[b]));
    for (let c = 0; c < HOME.colonies; c++) {
      const own = order.slice(Math.round(c * order.length / HOME.colonies), Math.round((c + 1) * order.length / HOME.colonies));
      const mx = own.reduce((t, i) => t + pts[i].x, 0) / own.length;
      const my = own.reduce((t, i) => t + pts[i].y, 0) / own.length;
      const ox = cx + (mx - cx) * HOME.apart, oy = cy + (my - cy) * HOME.apart;
      const sp = own.map(i => ({ i, r: pts[i].r, x: ox + (pts[i].x - mx) * HOME.tight, y: oy + (pts[i].y - my) * HOME.tight }));
      for (let step = 0; step < 60; step++) {
        for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) {
          const a = sp[i], b = sp[j];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
          const push = (a.r + b.r + gap * 0.35 - d) * 0.25;
          if (push <= 0) continue;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
      for (const q of sp) {
        const n = this.nodes[q.i];
        n.colony = c;
        n.splitX = q.x / this.w;
        n.splitY = q.y / this.h;
      }
    }
  }

  _spriteFor(radius) {
    const bucket = Math.max(5, Math.min(14, Math.round(radius)));
    let sp = this.sprites.get(bucket);
    if (!sp) {
      sp = makeSphereSprite(bucket);
      sp.fine = makeSphereSprite(bucket, 4);           // sharp when enlarged; the lines show through
      this.sprites.set(bucket, sp);
    }
    return sp;
  }

  seed() {
    const rand = mulberry32(42);
    const count = this.w < 900 ? 36 : 56;
    this.nodes = Array.from({ length: count }, (_, i) => {
      const isSphere = rand() < 0.34;
      const radius = isSphere ? 5 + rand() * 9 : 1.4 + rand() * 2;
      const edgeAngle = rand() * TAU;
      const edgeRadius = 0.44 + rand() * 0.08;
      const edgeX = 0.5 + Math.cos(edgeAngle) * edgeRadius;
      const edgeY = 0.5 + Math.sin(edgeAngle) * edgeRadius;

      const cAngle = rand() * TAU;
      const cDist = Math.pow(rand(), 0.7) * 0.16;
      const clusterX = 0.5 + Math.cos(cAngle) * cDist;
      const clusterY = 0.5 + Math.sin(cAngle) * cDist * 0.85;

      return {
        id: i,
        edgeX, edgeY, clusterX, clusterY,
        nx: clusterX, ny: clusterY,
        vx: 0, vy: 0,
        ox: 0, oy: 0,
        bx: 0, by: 0, wx: 0, wy: 0, hot: 0, lit: 0, flash: 0, follow: 0, snap: 0, show: 0, sx: 0, sy: 0, dz: 0, thread: 0, tint: 0,     // HOME play
        x: clusterX * this.w, y: clusterY * this.h,
        radius,
        isSphere,
        sprite: isSphere ? this._spriteFor(radius) : null,
        phase: rand() * TAU,
        speed: 0.25 + rand() * 0.4,
        maxLinks: isSphere ? 3 : 2
      };
    });
    this.links.clear();
    this._edges = [];
    this._layoutHome();
    if (!this.reduced) this.nodes.forEach(n => { n.nx = n.splitX; n.ny = n.splitY; });      // start in the colonies
  }

  /* ---- Scene API --------------------------------------------------------- */

  setMode(mode) {
    if (mode === 'home' && this.mode !== 'home' && !this.reduced) {      // coming back: split again, like the first visit
      this._clock = HOME.splitAt;
      this._hold = HOME.introS;
      this._join.fill(0);
    }
    this.mode = mode;
    if (mode === 'home') this.targetConvergence = this.reduced ? 1 : HOME.start;
  }

  setDim(v) {
    this._dimTarget = clamp(v, 0, 1);
    this.canvas.style.opacity = this._dimTarget;
  }

  setSphereAlpha(v) { this._sphereTarget = clamp(v, 0, 1); }
  setContrast(v)    { this._contrastTarget = clamp(v, 1, 2.5); }
  setDotScale(v)    { this._dotScaleTarget = clamp(v, 0.5, 2.5); }
  setSphereDots(on) { this._sphereDotsTarget = on ? 1 : 0; }
  setLook(on, size) { this._lookTarget = on ? 1 : 0; if (on) this._lookSizeTarget = size ?? 1; }      // big glowing spheres and strong lines, as on HOME
  setCrisp(on, max) { this._crispTarget = on ? 1 : 0; if (on) this._crispMax = max ?? CRISP.pointMax; }      // max = largest point, px
  setActiveGroup(g) { this._activeGroup = g; }
  setFill(v)        { this._fill = clamp(v, 0, 1); }
  setPreview(name)  { this._preview = this.reduced ? null : name; }
  setInteractive(v) { this._interactive = !!v; }

  positionsOnScreen() {
    return this.nodes.map(n => ({ x: n.x, y: n.y }));
  }

  morphTo(opts) {
    const {
      positions, edges, delays, motion,
      seconds = 2, k, seed, cross, groups, jump, reach,
      accent                                             // per node: true = ocean green (only while crisp)
    } = opts;
    if (!positions || positions.length !== this.nodes.length) return;

    this._home = false;
    this._autoConverge = false;

    const starts = this.nodes.map(n => ({ x: n.x, y: n.y }));

    if (jump) {
      for (let i = 0; i < this.nodes.length; i++) {
        this.nodes[i].x = positions[i].x;
        this.nodes[i].y = positions[i].y;
      }
    }

    this._morph = {
      starts: jump ? positions.map(p => ({ x: p.x, y: p.y })) : starts,
      targets: positions,
      delays: delays || null,
      motion: motion || null,
      groups: groups || null,
      accent: accent || null,
      duration: this.reduced ? 0 : Math.max(0, seconds),
      elapsed: 0,
      done: false
    };

    if (edges === 'keep') {
      /* keep whatever is showing */
    } else if (Array.isArray(edges)) {
      this._edgeMode = 'explicit';
      this._edges = edges.map(([i, j, type]) => ({
        i, j, type: type || 'web', strength: 0
      }));
      this.links.clear();
    } else if (k != null) {
      this._edgeMode = 'explicit';
      this._edges = this._wireOnce(positions, k, groups, cross, seed, reach);
      this.links.clear();
    } else {
      this._edgeMode = 'explicit';
      this._edges = [];
      this.links.clear();
    }

    if (this.reduced || seconds <= 0) {
      this._morph.elapsed = this._morph.duration;
      this._morph.done = true;
      for (let i = 0; i < this.nodes.length; i++) {
        this.nodes[i].x = positions[i].x;
        this.nodes[i].y = positions[i].y;
      }
      this._edges.forEach(e => { e.strength = 1; });
    }
  }

  morphHome() {
    const minX = (this.mode === 'home' || this.w <= 900) ? 0 : this.w * 0.48;
    const spanW = Math.max(140, this.w - minX);

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      n.nx = clamp((n.x - minX) / spanW, 0.04, 0.96);
      n.ny = clamp(n.y / this.h, 0.06, 0.94);
      n.vx = 0;
      n.vy = 0;
    }

    this._home = true;
    this._morph = null;
    this._edgeMode = 'auto';
    this._edges = [];
    this._autoConverge = true;
  }

  growNetwork() {
    this._fill = 1;
    this._interactive = false;
    this._homeOn = true;

    if (this.reduced) {
      this.convergence = 1;
      this.targetConvergence = 1;
      this._autoConverge = true;
      this._home = true;
      return Promise.resolve();
    }

    this.targetConvergence = HOME.start;
    this._autoConverge = false;
    this._home = true;

    return new Promise(resolve => { this._growResolve = resolve; });
  }

  /* ---- One-shot auto-wiring for scene shapes ----------------------------- */

  _wireOnce(targets, maxK = 2, groups, cross = 0, wireSeed = 1, reach = Infinity) {      // reach = longest link, px
    const n = targets.length;
    const rand = mulberry32(wireSeed);
    const edges = [];
    const have = new Set();
    const degree = new Array(n).fill(0);
    const key = (a, b) => a < b ? (a << 10) | b : (b << 10) | a;

    for (let i = 0; i < n; i++) {
      if (degree[i] >= maxK) continue;
      const dists = [];
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dx = targets[i].x - targets[j].x;
        const dy = targets[i].y - targets[j].y;
        dists.push({ j, d: dx * dx + dy * dy, same: !groups || groups[i] === groups[j] });
      }
      dists.sort((a, b) => {
        if (groups && a.same !== b.same) return a.same ? -1 : 1;
        return a.d - b.d;
      });

      for (const { j, d } of dists) {
        if (degree[i] >= maxK) break;
        if (d > reach * reach) continue;
        if (degree[j] >= maxK) continue;
        const k = key(i, j);
        if (have.has(k)) continue;
        have.add(k);
        edges.push({ i: Math.min(i, j), j: Math.max(i, j), type: 'web', strength: 0 });
        degree[i]++;
        degree[j]++;
      }
    }

    if (groups && cross > 0) {
      let added = 0;
      for (let attempt = 0; attempt < cross * 20 && added < cross; attempt++) {
        const a = Math.floor(rand() * n);
        const b = Math.floor(rand() * n);
        if (a === b || groups[a] === groups[b]) continue;
        const k = key(a, b);
        if (have.has(k)) continue;
        have.add(k);
        edges.push({ i: Math.min(a, b), j: Math.max(a, b), type: 'web', strength: 0 });
        added++;
      }
    }

    return edges;
  }

  /* ---- Home-mode autonomous rewiring ------------------------------------- */

  _rewire(interval) {
    const mix = this._homeMix;
    const maxDist = lerp(115 - this.convergence * 26, Math.sqrt(this.w * this.h) * HOME.reach, mix);
    const extra = Math.round(mix * HOME.extraLinks);
    const maxDistSq = maxDist * maxDist;
    const degree = new Array(this.nodes.length).fill(0);

    for (const [key, link] of this.links.entries()) {
      const a = this.nodes[link.i];
      const b = this.nodes[link.j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      link.age += interval;

      const held = link.i === this._grab || link.j === this._grab;      // a dragged node stretches its links before they let go
      if (link.spark) link.spark = link.spark < 0.05 ? 0 : link.spark * Math.exp(-0.7 * interval);
      const torn = !this._together(a, b, 0.55) || d > maxDist * (held ? 2.4 : 1.25);
      if (!link.made && (torn || (link.age > lerp(8.5, HOME.linkAge * (link.life || 1), mix) && !held))) {
        link.strength -= torn ? 0.22 : lerp(0.22, HOME.linkOut, mix);      // old links on HOME let go slowly
        if (link.strength <= 0) { this.links.delete(key); continue; }
      } else {
        link.strength = clamp(link.strength + lerp(0.14, this._fill < 1 ? 0.14 : HOME.linkIn, mix));
      }
      degree[link.i]++;
      degree[link.j]++;
    }

    const connectProb = 0.16 + this.convergence * 0.22 + mix * 0.2;
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      if (degree[i] >= a.maxLinks + extra) continue;
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        if (degree[j] >= b.maxLinks + extra) continue;
        const key = `${i}:${j}`;
        if (this.links.has(key) || !this._together(a, b, 0.65)) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        if (dx * dx + dy * dy < maxDistSq && Math.random() < connectProb) {
          const met = mix > 0.5 && a.colony !== b.colony && !this.reduced;      // a new tie between two colonies lights up
          this.links.set(key, { i, j, strength: met ? 0.4 : lerp(0.18, 0.05, mix), age: 0, life: 0.5 + Math.random(), spark: met ? 1 : 0 });
          if (met) a.flash = b.flash = 0.8;
          degree[i]++;
          degree[j]++;
          if (degree[i] >= a.maxLinks + extra) break;
        }
      }
    }
  }

  /* ---- Animation loop ---------------------------------------------------- */

  start() {
    const tick = now => {
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      this.time += dt;
      this._update(dt);
      this.draw(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  _update(dt) {
    this.calm += dt * HOME.pace;
    const pRate = 1 - Math.exp(-HOME.previewRate * dt), preview = this.mode === 'home' ? this._preview : null;
    this._gather += ((preview === 'gather' ? 1 : 0) - this._gather) * pRate;
    this._layers += ((preview === 'layers' ? 1 : 0) - this._layers) * pRate;
    const sRate = 1 - Math.exp(-3 * dt);
    this._sphereCurrent += (this._sphereTarget - this._sphereCurrent) * sRate;
    const eRate = this.reduced ? 1 : sRate;            // reduced motion: emphasis switches at once
    this._contrast += (this._contrastTarget - this._contrast) * eRate;
    this._dotScale += (this._dotScaleTarget - this._dotScale) * eRate;
    this._sphereDots += (this._sphereDotsTarget - this._sphereDots) * eRate;
    this._look += (this._lookTarget - this._look) * eRate;
    this._crisp += (this._crispTarget - this._crisp) * eRate;
    const m = this._morph;
    this.nodes.forEach((n, i) => {
      const green = m && ((m.accent && m.accent[i]) || (m.groups && m.groups[i] === this._activeGroup));
      n.tint += ((green ? 1 : 0) - n.tint) * eRate;
    });
    this._lookSize += (this._lookSizeTarget - this._lookSize) * eRate;
    this._homeMix += ((this._homeOn && this.mode === 'home' ? 1 : 0) - this._homeMix) * eRate;

    if (this._home && !this._morph) {
      if (!this.reduced) {
        if (this._autoConverge) {
          const rate = 0.012 + this.convergence * 0.032;
          this.targetConvergence = clamp(this.targetConvergence + dt * rate, 0, 1);
        }
        const follow = 0.45 + this.convergence * 0.95;
        this.convergence += (this.targetConvergence - this.convergence) * (1 - Math.exp(-follow * dt));

        if (this._growResolve && Math.abs(this.convergence - this.targetConvergence) < 0.08) {
          this._autoConverge = true;
          this._growResolve();
          this._growResolve = null;
        }

        const interval = 0.18 + (1 - this.convergence) * 0.22;
        this._linkTimer += dt;
        if (this._linkTimer >= interval) {
          this._rewire(this._linkTimer);
          this._linkTimer = 0;
        }
      } else {
        this.convergence = this.targetConvergence;
        if (this._growResolve) {
          this._autoConverge = true;
          this._growResolve();
          this._growResolve = null;
        }
      }
    } else if (this._morph && !this._morph.done) {
      this._morph.elapsed += dt;
      if (this._morph.elapsed >= this._morph.duration) {
        this._morph.elapsed = this._morph.duration;
        this._morph.done = true;
      }
    }
  }

  draw(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const mix = this._homeMix;
    const N = this.nodes.length;
    const visible = Math.ceil(this._fill * N);
    if (visible <= 0) return;

    const minX = (this.mode === 'home' || this.w <= 900) ? 0 : this.w * 0.48;
    const spanW = Math.max(140, this.w - minX);

    this._cycle(dt);
    this._play(dt);
    this._depth(dt);
    this._pulse(dt);
    const grow = this.reduced ? 1 : 1 - Math.exp(-HOME.appear * dt);
    for (let i = 0; i < visible; i++) this.nodes[i].show += (1 - this.nodes[i].show) * grow;      // loading: nodes grow in one by one

    if (this._home && !this._morph) {
      const pull = 0.25 + this.convergence * 1.35;
      const waveAmp = 0.022 + (1 - this.convergence) * 0.015;
      const damp = Math.exp(-2.1 * dt);
      const H = this.w > 900 ? HOME.wide : HOME.narrow;
      const swell = Math.sin(this.calm * TAU / HOME.breathS) * HOME.breath * mix * this.convergence;
      const orbit = HOME.orbit * mix;
      const g = this._grab >= 0 ? this.nodes[this._grab] : null;
      const gx = g ? g.nx - g.ax : 0, gy = g ? g.ny - g.ay : 0;     // how far it has been dragged

      for (let i = 0; i < N; i++) {
        const n = this.nodes[i];
        // while apart, a colony wanders as one, as if searching
        const join = this._join[n.colony], seek = (1 - join) * mix * 0.014;
        const far = 1 + this._burst * HOME.burst * (1 - join);
        let restX = lerp(H.cx + (n.splitX - H.cx) * far, n.homeX, join) + Math.sin(this.calm * 0.7 + n.colony * 1.9) * seek;
        let restY = lerp(H.cy + (n.splitY - H.cy) * far, n.homeY, join) + Math.cos(this.calm * 0.55 + n.colony * 2.6) * seek;
        restX = lerp(restX, H.cx, this._gather * HOME.gather);
        restY = lerp(lerp(restY, H.cy, this._gather * HOME.gather), n.layerY, this._layers * HOME.layers);
        let anchorX = lerp(n.edgeX, lerp(n.clusterX, restX, mix), this.convergence);
        let anchorY = lerp(n.edgeY, lerp(n.clusterY, restY, mix), this.convergence);
        n.ax = anchorX;
        n.ay = anchorY;

        if (i === this._target) { anchorX = n.nx; anchorY = n.ny; }      // waits to be caught
        anchorX += gx * n.follow;
        anchorY += gy * n.follow;
        const spring = pull * lerp(1, HOME.pull, mix) + n.snap * 9 + Math.max(this._gather, this._layers) * 4;      // a preview answers a little faster

        if (n === g) {                                   // held: glides to the mouse, minus its own offsets
          const k = 1 - Math.exp(-14 * dt);
          n.nx = clamp(n.nx + ((this.pointer.x - n.bx - n.ox - minX) / spanW - n.nx) * k, 0.02, 0.98);
          n.ny = clamp(n.ny + ((this.pointer.y - n.by - n.oy) / this.h - n.ny) * k, 0.03, 0.97);
          n.vx = 0;
          n.vy = 0;
        } else if (!this.reduced) {
          n.vx = (n.vx + ((anchorX - n.nx) * spring + Math.cos(this.calm * 0.45 * n.speed + n.phase) * waveAmp) * dt) * damp;
          n.vy = (n.vy + ((anchorY - n.ny) * spring + Math.sin(this.calm * 0.38 * n.speed + n.phase * 1.2) * waveAmp) * dt) * damp;
          n.nx = clamp(n.nx + n.vx * dt, 0.04, 0.96);
          n.ny = clamp(n.ny + n.vy * dt, 0.06, 0.94);
        } else {
          n.nx = anchorX;
          n.ny = anchorY;
        }

        n.x = minX + n.nx * spanW;
        n.y = n.ny * this.h;
        if (!this.reduced) {                             // the breath, and a slow orbit of its own
          n.bx = (n.x - H.cx * this.w) * swell + Math.sin(this.calm * n.speed * 1.3 + n.phase) * orbit + n.dz * this._driftX;
          n.by = (n.y - H.cy * this.h) * swell + Math.cos(this.calm * n.speed + n.phase * 1.3) * orbit + n.dz * this._driftY;
          n.x += n.bx;
          n.y += n.by;
        }
      }
      // reduced motion: nothing re-wires over time, so tie the still picture once
      if (this.reduced && this._homeOn && this.mode === 'home' && !this.links.size) {
        for (let k = 0; k < 12; k++) this._rewire(0);
        for (const l of this.links.values()) l.strength = 1;
      }
    } else if (this._morph) {
      const m = this._morph;
      const t = m.duration > 0 ? clamp(m.elapsed / m.duration) : 1;

      for (let i = 0; i < N; i++) {
        const n = this.nodes[i];
        const delay = m.delays ? (m.delays[i] || 0) : 0;
        const prog = clamp((t - delay * MORPH_SPREAD) / (1 - delay * MORPH_SPREAD));
        const eased = prog < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * prog) : 1;

        let px = lerp(m.starts[i].x, m.targets[i].x, eased);
        let py = lerp(m.starts[i].y, m.targets[i].y, eased);

        if (m.motion && !this.reduced && eased > 0.5) {
          const blend = (eased - 0.5) * 2;
          const [dx, dy] = m.motion(i, this.time);
          px += dx * blend;
          py += dy * blend;
        }

        n.x = px;
        n.y = py;
      }
    }

    /* ---- pointer displacement (all states) ----
       The push eases in and out (ox/oy) instead of being added at once: an
       instant push flips a node to the other side as the cursor crosses it,
       up to ~27px in one frame, which made every habitat jerk under the mouse. */
    if (!this.reduced) {
      const strong = this._interactive && this._home && this.mode === 'home';   // _interactive stays on after Home, so check the mode too
      const on = this._grab < 0 && (strong ? this.pointer.over || this._touching : this.pointer.active && this.w > 900);
      const pressed = strong && this._press && this._press.moved;
      const maxR = strong ? HOME.touchR * (pressed ? 1.35 : 1) : 120;      // px reach around the cursor
      const maxPush = 6;                        // px; habitats stay subtle
      const lean = HOME.lean * (pressed ? 1.7 : 1);
      const ease = 1 - Math.exp(-6 * dt);       // glide rate. Higher = snappier
      const r2 = maxR * maxR;
      for (let i = 0; i < visible; i++) {
        const nd = this.nodes[i];
        let tx = 0, ty = 0;
        if (on) {
          const dx = nd.x - this.pointer.x;
          const dy = nd.y - this.pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2 && d2 > 1) {
            const dist = Math.sqrt(d2);
            // HOME: nodes lean towards the pointer, most at mid-distance; one right
            // under it stays put, so it can be caught. Elsewhere: a small push away.
            const push = strong ? -Math.sin(Math.PI * clamp((dist - 30) / (maxR - 30))) * Math.min(lean, dist * 0.4)
                                : (1 - dist / maxR) * maxPush;
            tx = (dx / dist) * push;
            ty = (dy / dist) * push;
          }
        }
        tx += nd.wx;
        ty += nd.wy;
        if (strong) {                           // a damped spring: swings in, settles back when released
          nd.sx += ((tx - nd.ox) * HOME.spring - nd.sx * HOME.damping) * dt;
          nd.sy += ((ty - nd.oy) * HOME.spring - nd.sy * HOME.damping) * dt;
          nd.ox += nd.sx * dt;
          nd.oy += nd.sy * dt;
        } else {
          nd.sx = nd.sy = 0;
          nd.ox += (tx - nd.ox) * ease;
          nd.oy += (ty - nd.oy) * ease;
        }
        nd.x += nd.ox;
        nd.y += nd.oy;
      }
      this._threads(dt, strong && on && this._hover < 0, maxR);
    }

    this._frameCounter = (this._frameCounter + 1) & 1;
    if (!this.reduced && this._frameCounter === 0 && mix < 0.5 && this._crisp < 0.5) {     // HOME is spaced in _layoutHome(), the core in past.js
      for (let i = 0; i < visible; i++) {
        const a = this.nodes[i];
        for (let j = i + 1; j < visible; j += 2) {
          const b = this.nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minSep = (a.radius + b.radius) * 1.25;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < minSep * minSep) {
            const d = Math.sqrt(d2);
            const overlap = (minSep - d) * 0.1;
            const ox = (dx / d) * overlap;
            const oy = (dy / d) * overlap;
            a.x -= ox; a.y -= oy;
            b.x += ox; b.y += oy;
          }
        }
      }
    }

    /* ---- edges ---- */
    ctx.lineCap = 'round';

    if (this._edgeMode === 'auto') {
      for (const link of this.links.values()) {
        if (link.i >= visible || link.j >= visible) continue;
        const a = this.nodes[link.i];
        const b = this.nodes[link.j];
        const bend = this._bend(link);
        const mx = (a.x + b.x) * 0.5 + (b.y - a.y) * bend;
        const my = (a.y + b.y) * 0.5 - (b.x - a.x) * bend;
        const far = 1 + (a.dz + b.dz) * 0.5 * HOME.depthFade;
        const lit = Math.min(1, (a.lit + b.lit) / 2 + (link.spark || 0) * mix);
        const shown = link.strength * Math.min(a.show, b.show);
        ctx.strokeStyle = rgba(BONE, lerp(0.2, HOME.lineAlpha, mix) * shown * far);
        ctx.lineWidth = lerp(0.85 + link.strength * 0.6, HOME.linePx, mix);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        if (lit > 0.03 && mix > 0.01) {                    // active: the same line again in ocean green
          ctx.strokeStyle = rgba(OCEAN, HOME.activeAlpha * lit * shown * mix);
          ctx.stroke();
        }
      }
    } else {
      const m = this._morph;
      const t = m && m.duration > 0 ? clamp(m.elapsed / m.duration) : 1;

      for (const edge of this._edges) {
        if (edge.i >= visible || edge.j >= visible) continue;
        const dI = m && m.delays ? (m.delays[edge.i] || 0) : 0;
        const dJ = m && m.delays ? (m.delays[edge.j] || 0) : 0;
        const maxDelay = Math.max(dI, dJ);
        const ep = clamp((t - maxDelay * MORPH_SPREAD) / (1 - maxDelay * MORPH_SPREAD));
        if (ep <= 0.01) continue;

        const a = this.nodes[edge.i];
        const b = this.nodes[edge.j];
        const style_w = EDGE_W[edge.type] || 1;
        const style_a = EDGE_A[edge.type] || 0.2;
        const mx = (a.x + b.x) * 0.5 + (b.y - a.y) * 0.08;
        const my = (a.y + b.y) * 0.5 - (b.x - a.x) * 0.08;
        const fine = this._crisp, tint = Math.min(a.tint, b.tint) * fine;
        ctx.strokeStyle = rgba(BONE, lerp(lerp(Math.min(1, style_a * this._contrast), LOOK.lineAlpha, this._look), CRISP.lineAlpha, fine) * ep);
        ctx.lineWidth = lerp((0.85 + ep * 0.6) * lerp(style_w, LOOK.lineWidth, this._look), CRISP.linePx, fine);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        if (tint > 0.03) { ctx.strokeStyle = rgba(OCEAN, CRISP.activeAlpha * tint * ep); ctx.stroke(); }
      }
    }

    /* ---- HOME: threads to the pointer, bridges between colonies, pulses ---- */
    if (mix > 0.01 && !this.reduced) {
      const line = (x1, y1, x2, y2, s) => {
        ctx.strokeStyle = rgba(OCEAN, HOME.activeAlpha * s * mix);
        ctx.lineWidth = HOME.linePx;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2 + (y2 - y1) * 0.12, (y1 + y2) / 2 - (x2 - x1) * 0.12, x2, y2);
        ctx.stroke();
      };
      for (const n of this.nodes) if (n.thread > 0.02) line(n.x, n.y, this._tip.x, this._tip.y, n.thread);
      for (const b of this._bridges.values()) line(this.nodes[b.i].x, this.nodes[b.i].y, this.nodes[b.j].x, this.nodes[b.j].y, b.s);
      for (const p of this._pulses) {
        const l = p.link, a = this.nodes[l.i], b = this.nodes[l.j], bend = this._bend(l);
        const mx = (a.x + b.x) * 0.5 + (b.y - a.y) * bend, my = (a.y + b.y) * 0.5 - (b.x - a.x) * bend;
        const u = p.from === l.i ? p.t : 1 - p.t, v = 1 - u;
        const on = Math.sin(Math.PI * clamp(p.t)) * mix * l.strength;
        ctx.strokeStyle = rgba(OCEAN, HOME.activeAlpha * on);      // the filament lights up, a tiny point runs along it
        ctx.lineWidth = HOME.linePx;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        ctx.fillStyle = rgba(OCEAN, on);
        ctx.beginPath();
        ctx.arc(v * v * a.x + 2 * v * u * mx + u * u * b.x, v * v * a.y + 2 * v * u * my + u * u * b.y, 1.2, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (this._target >= 0 && this._grab >= 0) {          // preview of the tie to be made
      const a = this.nodes[this._grab], b = this.nodes[this._target];
      ctx.strokeStyle = rgba(AMBER, 0.85);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    /* ---- nodes ----
       HOME: crisp points without glow. Elsewhere: the soft Ocean balls. The two
       cross-fade (mix) when the reader travels. */
    const look = this._look, fine = this._crisp * (1 - mix), rest = (1 - mix) * (1 - this._crisp);
    const size = lerp(1, this._lookSize, look);
    const dotA = 0.74;                                  // the same in every network; setContrast() only changes the lines
    for (let i = 0; i < visible; i++) {
      const n = this.nodes[i];
      if (mix > 0.01) {
        const share = n.isSphere ? 0.5 + (n.radius - 5) / 18 : (n.radius - 1.4) / 4;                 // 0 to 1, by the node's own size
        const r = clamp(lerp(HOME.pointMin, HOME.pointMax, share) * (1 + n.dz * HOME.depthSize), HOME.pointMin, HOME.pointMax);
        const a = Math.min(1, 0.85 * (1 + n.dz * HOME.depthFade)) * n.show * mix;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, TAU);
        ctx.fillStyle = rgba(BONE, a);
        ctx.fill();
        if (n.lit > 0.03) { ctx.fillStyle = rgba(OCEAN, Math.min(1, n.lit) * a); ctx.fill(); }
        if (i === this._hover || i === this._target) {                         // the node in hand
          ctx.strokeStyle = rgba(AMBER, 0.9 * n.lit);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 6, 0, TAU);
          ctx.stroke();
        }
      }
      if (fine > 0.01) {
        const share = clamp(n.isSphere ? 0.5 + (n.radius - 5) / 18 : (n.radius - 1.4) / 4);
        ctx.beginPath();
        ctx.arc(n.x, n.y, lerp(CRISP.pointMin, this._crispMax, share), 0, TAU);
        ctx.fillStyle = rgba(BONE, 0.85 * fine);
        ctx.fill();
        if (n.tint > 0.03) { ctx.fillStyle = rgba(OCEAN, n.tint * fine); ctx.fill(); }
      }
      if (rest < 0.01) continue;
      if (n.isSphere && n.sprite) {
        if (this._sphereCurrent > 0.01) {
          const half = n.sprite.half * n.show * size;
          const alpha = this._sphereCurrent * lerp(1, LOOK.soft, look) * rest;
          if (look < 0.99) {
            ctx.globalAlpha = alpha * (1 - look);
            ctx.drawImage(n.sprite.canvas, n.x - half, n.y - half, half * 2, half * 2);
          }
          if (look > 0.01) {
            ctx.globalAlpha = alpha * look;
            ctx.drawImage(n.sprite.fine.canvas, n.x - half, n.y - half, half * 2, half * 2);
          }
          ctx.globalAlpha = 1;
        }
        // the sprite fades out, the dot fades in: sphere radius 5–14 maps to the
        // small-dot range 1.4–3.4 px, so these nodes read like the others
        const dotOn = this._sphereDots * (1 - this._sphereCurrent) * rest;
        if (dotOn > 0.01) {
          ctx.fillStyle = rgba(BONE, dotA * dotOn);
          ctx.beginPath();
          ctx.arc(n.x, n.y, (1.4 + (n.radius - 5) * 0.22) * this._dotScale, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = rgba(BONE, dotA * rest);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * this._dotScale * n.show * size, 0, TAU);
        ctx.fill();
      }
    }
  }
}
