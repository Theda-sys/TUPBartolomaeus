/* ==========================================================================
   Stage 6: Look into the past (DOWN): sedaDNA story, sediment column, book
   --------------------------------------------------------------------------
   PURPOSE
     A short scroll story (brief §2, DOWN). The one field changes shape:
       suspend  loose particles drifting, over the "from mud" photo
       core     they settle into the sediment column, the bottom (oldest)
                layer first: "each layer was deposited on top of the last"
     The column's layers and the book's pages come from data/timeline.json.
     Scrolling down the story walks down the column: the layer you are "in"
     lights up, so the deeper you scroll, the older the layer (PLAN §2: the
     core is the time machine). A layer opens the book at its page.
   BOOK
     A native <dialog>: focus stays inside, Esc closes, ← → turn pages.
     Every page shows its title and where it sits on the column ("Layer 2 of 4
     · counted from the base", or "Not tied to one layer in this sketch").
     "placeholder" pages show only that: no verified copy yet (decision 5 in
     TODO.md), and since 2026-12-22 no "Page coming" filler either (Theda).
     "ready" pages add a short factual summary and list their sources as
     footnotes; a paragraph with an unknown or blocked reference is hidden
     (the same rule as js/lib/refs.js). A horizon is a short summary, never
     a paper or an essay: a page longer than MAX_PARAS / MAX_CHARS is still
     shown in full but logs a console warning.
   NOTE
     The column is schematic, not to scale, and labelled so on wide screens.
   STAGE 7 (2026-12-19)
     After the column comes "how do we know ancient is ancient?" Its beats
     carry data-shape="damage": the column fades out, the particles let go of
     it and drift, dimmed, and the DNA damage figure (js/scenes/damage.js)
     takes over. Each damage beat's data-damage names the figure's state.
     Only the "core" beats walk down the column now.
   STAGE 8 (2026-12-20)
     At the end of the story a button, "Dive into ancient environments"
     (renamed 2026-12-22; was "Reconstruct deep time"), opens #past/travel. The journey: the story fades, the column comes back and
     its layers light up one by one, today first, the oldest last. Then the
     build-up (js/scenes/travel.js) stacks life on the microbes. Esc or
     "Back to the story" return here; Up, wheel up or a swipe go HOME.
     Reduced motion skips the journey: the finished stack appears at once.
   CORE DRAWING (2026-12-31)
     Each layer has its own small network (STRATA below), drawn fine and without
     glow (field.setCrisp). How full a layer looks is a drawing choice, not a
     measurement; the caption says "Schematic".
   ONE SEQUENCE (2026-12-22)
     Stratigraphy and sedaDNA are steps (.seq__step) inside one beat. sedaDNA
     merged Superposition and Archive later the same day: one long "core"
     step, so the layer walk below runs across its height. The story is watched
     per element with a data-shape (steps and the damage beat), not per .beat,
     so the shape changes and the layer walk are the same as before.
     While the damage figure is up the realm gets .is-damage, so the timeline
     rail (top right, past.css) steps aside instead of overlapping it.
   ========================================================================== */

import { clamp, mulberry32 } from '../lib/motion.js';
import { refsReady, usable, STATUS_TEXT } from '../lib/refs.js';
import { initDamage } from './damage.js';
import { initTravel } from './travel.js';

const WIDE_MIN    = 900;    // px; must match the 900px breakpoint in past.css
const DIM_SUSPEND = 1.0;    // field brightness over the photo
const DIM_CORE    = 1.0;    // field brightness once it is the column (the lines are already faint: CRISP in field.js)
const DIM_DAMAGE  = 0.22;   // field brightness behind the DNA figure (stage 7). Higher = the dots compete with the letters
const SPHERE_LEFT = 0.35;   // the soft balls behind the DNA figure
const AIR         = 0.06;   // first screen: space between the nodes (share of the picture). Higher = more even
const REACH       = 0.32;   // first screen: longest line (share of the picture). Higher = longer, more crossing lines
const STACK_NODES = 1;      // build-up: size of the nodes. 1 = as in Ocean, like every other network
// the network inside each layer, top (youngest) first. A drawing, not data.
//   share   part of all nodes. Higher = fuller layer
//   links   pairs = loose fragments · web = every node tied to its k nearest · lattice = regular grid
//   jitter  how far nodes leave their grid place (0 = exactly on it)
const STRATA = [
  { share: 0.13, links: 'pairs',   jitter: 0.8 },          // industrialisation: fragments
  { share: 0.28, links: 'web', k: 2, jitter: 0.7 },        // farming: thinner web
  { share: 0.41, links: 'web', k: 4, jitter: 0.6 },        // humans arrive: dense, coupled web
  { share: 0.18, links: 'lattice', jitter: 0 }             // ice age: sparse lattice, standing on the base
];
const DEPOSIT_S   = 3.4;    // s for the column to settle, bottom layer first. Higher = slower
const PHOTO_AFTER = 2500;   // ms after HOME before the "from mud" photo starts loading
const TURN_MS     = 220;    // page fade when turning
const JOURNEY_IN  = 0.3;    // s before the first layer lights up (the column comes back first)
const JOURNEY_STEP = 0.2;   // s per layer on the way down. Higher = a slower journey
const JOURNEY_ON   = false;  // true = the column lights up layer by layer before the build-up; false = straight to the build-up
const MAX_PARAS   = 3;      // a "ready" horizon page above this many paragraphs logs a warning (not cut)
const MAX_CHARS   = 700;    // ...or above this many characters in total. Higher = longer pages pass quietly

// where the drifting particles float: right part (wide) or top part (narrow)
const area = () => innerWidth > WIDE_MIN
  ? { x: innerWidth * 0.50, y: innerHeight * 0.18, w: innerWidth * 0.42, h: innerHeight * 0.70 }
  : { x: innerWidth * 0.05, y: innerHeight * 0.07, w: innerWidth * 0.90 - 80, h: innerHeight * 0.44 };

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function initPast(field) {
  const realm  = document.querySelector('.realm--past');
  const scroll = realm.querySelector('.realm__scroll');
  const beats  = [...scroll.querySelectorAll('[data-shape]')];   // story steps + damage beat, in reading order
  const core   = realm.querySelector('.core');
  const list   = core.querySelector('.core__layers');
  const photo  = document.querySelector('.backdrop__img[data-place="mud"]');
  const ice    = document.querySelector('.backdrop__img[data-place="ice"]');   // travel background: cave.png, left panel
  const n      = field.nodeCount;
  const damage = initDamage(realm.querySelector('.damage'), field.reduced);   // stage 7
  const travel = initTravel(field);                                           // stage 8
  const travelEl = realm.querySelector('.travel');
  const goBack   = realm.querySelector('.travel-go');

  // four fixed random numbers per node: the same particle lands in the same place every time
  const rand = mulberry32(6);
  const U = Array.from({ length: n }, () => [rand(), rand(), rand(), rand()]);

  let active = false;
  let shape  = null;
  let pages  = [];
  let layers = [];           // layer buttons, top (youngest) first
  let lastBeat = beats[0];   // the story beat on screen, to come back to after travelling
  let inTravel = false;
  let jTimers  = [];
  const later  = (s, fn) => jTimers.push(setTimeout(fn, s * 1000));
  const stopJourney = () => { jTimers.forEach(clearTimeout); jTimers = []; };

  const shapes = {
    suspend() {
      const A = area(), S = clamp(Math.min(innerWidth, innerHeight) / 800, 0.6, 1.3);
      const positions = U.map(([u, v]) => ({ x: A.x + u * A.w, y: A.y + v * A.h }));
      // push the nodes apart until the big spheres have air around them, as on HOME
      const R = field.nodes.map(q => field._homeR(q));
      const air = Math.sqrt(A.w * A.h) * AIR;
      for (let step = 0; step < 60; step++) {
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const p = positions[i], q = positions[j];
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01;
          const push = (R[i] + R[j] + air - d) * 0.25;
          if (push <= 0) continue;
          p.x -= (dx / d) * push; p.y -= (dy / d) * push;
          q.x += (dx / d) * push; q.y += (dy / d) * push;
        }
        for (const p of positions) { p.x = clamp(p.x, A.x, A.x + A.w); p.y = clamp(p.y, A.y, A.y + A.h); }
      }
      // particles in water: slow small loops, each at its own pace
      const motion = (i, t) => {
        const [, , a, b] = U[i];
        return [Math.sin(t * (0.10 + a * 0.12) + b * 6.3) * 10 * S,
                Math.cos(t * (0.08 + b * 0.10) + a * 6.3) * 7 * S];
      };
      return { positions, k: 6, reach: Math.sqrt(A.w * A.h) * REACH, motion, seed: 21 };
    },
    core() {
      const bands = layers.map(b => b.getBoundingClientRect());
      if (!bands.length) return shapes.suspend();     // no timeline.json: stay as particles
      const L = bands.length, pad = 12;
      const kind = b => STRATA[b] || STRATA[1];
      const total = bands.reduce((s, _, b) => s + kind(b).share, 0);
      const counts = bands.map((_, b) => Math.floor((n * kind(b).share) / total));
      counts[counts.indexOf(Math.max(...counts))] += n - counts.reduce((a, b) => a + b, 0);      // leftovers go to the fullest layer
      const positions = [], groups = [], delays = [], edges = [];
      bands.forEach((r, b) => {
        const S = kind(b), count = counts[b], first = positions.length;
        const w = r.width - 2 * pad, h = r.height - 2 * pad;
        const cols = clamp(Math.round(Math.sqrt((count * w) / Math.max(1, h))), 1, Math.max(1, count));
        const rows = Math.ceil(count / cols);
        for (let c = 0; c < count; c++) {
          const [u, v] = U[positions.length];
          const row = Math.floor(c / cols);                      // row 0 is the lowest: a layer stands on its base
          const inRow = S.links === 'lattice' ? cols : Math.min(cols, count - row * cols);
          positions.push({
            x: r.left + pad + ((c % cols + 0.5 + (u - 0.5) * S.jitter) / inRow) * w,
            y: r.bottom - pad - ((row + 0.5 + (v - 0.5) * S.jitter) / rows) * h
          });
          groups.push(b);
          delays.push(clamp((L - 1 - b) / L + u * 0.12));        // the bottom layer settles first
        }
        if (S.links === 'pairs') {
          for (let c = 0; c + 1 < count; c += 2) if (c % cols + 1 < cols) edges.push([first + c, first + c + 1]);
        } else if (S.links === 'lattice') {
          for (let c = 0; c < count; c++) {
            if (c % cols + 1 < cols && c + 1 < count) edges.push([first + c, first + c + 1]);
            if (c + cols < count) edges.push([first + c, first + c + cols]);
          }
        } else {
          const have = new Set();
          for (let i = first; i < first + count; i++) {
            const near = [];
            for (let j = first; j < first + count; j++) {
              if (j !== i) near.push([Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y), j]);
            }
            near.sort((p, q) => p[0] - q[0]).slice(0, S.k).forEach(([, j]) => {
              const key = `${Math.min(i, j)}:${Math.max(i, j)}`;
              if (!have.has(key)) { have.add(key); edges.push([Math.min(i, j), Math.max(i, j)]); }
            });
          }
        }
      });
      return { positions, groups, delays, edges };
    },
    // stage 7: the column lets go; the particles drift again, dimmed behind the figure
    damage() {
      return { ...shapes.suspend(), seed: 23 };
    }
  };

  // ---- the "from mud" photo ------------------------------------------------
  let wantPhoto = false;
  const loadPhoto = () => {
    if (!photo || photo.getAttribute('src')) return;
    photo.sizes  = '(min-width: 901px) 58vw, 100vw';
    photo.srcset = photo.dataset.srcset;
    photo.src    = photo.dataset.src;
  };
  const showPhoto = on => {
    wantPhoto = on;
    if (!photo) return;
    if (!on) { photo.classList.remove('is-on'); photo.parentElement.classList.remove('is-mud'); return; }
    loadPhoto();
    photo.decode().catch(() => {}).then(() => {
      if (!wantPhoto || !active) return;
      photo.classList.add('is-on');
      photo.parentElement.classList.add('is-mud');     // the charcoal vignette (past.css)
    });
  };
  setTimeout(loadPhoto, PHOTO_AFTER);                  // quietly, once HOME is up

  // ---- the layer you are "in": deeper scroll = older layer -----------------
  const coreBeats = beats.filter(b => b.dataset.shape === 'core');   // stage 7 beats come after these
  const here = () => {
    if (shape !== 'core' || !layers.length) { field.setActiveGroup(-1); return; }
    const first = coreBeats[0];
    const last  = coreBeats[coreBeats.length - 1];
    const start = first.offsetTop - innerHeight * 0.5;
    const end   = last.offsetTop + last.offsetHeight - innerHeight;
    const p = clamp((scroll.scrollTop - start) / Math.max(1, end - start));
    const k = Math.min(layers.length - 1, Math.floor(p * layers.length));
    layers.forEach((b, j) => b.classList.toggle('is-here', j === k));
    field.setActiveGroup(k);                          // its network turns ocean green
  };
  let ticking = false;
  scroll.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; here(); });
  }, { passive: true });
  core.addEventListener('wheel', e => scroll.scrollBy({ top: e.deltaY }), { passive: true });   // the column scrolls the story too

  const use = (name, seconds) => {
    shape = name;
    const isCore = name === 'core';
    core.classList.toggle('is-on', isCore);
    core.inert = !isCore;
    realm.classList.toggle('is-damage', name === 'damage');   // timeline rail fades (past.css)
    field.setDim(isCore ? DIM_CORE : name === 'damage' ? DIM_DAMAGE : DIM_SUSPEND);
    field.setLook(name === 'suspend');                        // first screen: the network of the starting page
    field.setSphereAlpha(name === 'suspend' ? 1 : SPHERE_LEFT);
    field.setCrisp(isCore);                                   // the column: fine points and filaments, no glow
    showPhoto(name === 'suspend');
    if (name !== 'damage') damage.hide();
    field.morphTo({ ...shapes[name](), seconds: seconds ?? (isCore ? DEPOSIT_S : 2.2) });
    here();
  };

  // the beat crossing the middle of the screen sets the shape
  // damage beats only show the figure at "fresh"; the reader advances manually via the controls
  const io = new IntersectionObserver(entries => {
    if (!active || inTravel) return;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      lastBeat = e.target;
      const s = e.target.dataset.shape;
      if (s !== shape) use(s);
      if (s === 'damage') damage.show('fresh');
      if (e.target === beats[beats.length - 1]) realm.classList.add('is-end');
    }
  }, { root: scroll, rootMargin: '-45% 0px -45% 0px' });
  beats.forEach(b => io.observe(b));

  // ---- the book --------------------------------------------------------------
  const book   = document.getElementById('book');
  const mini   = book.querySelector('.book__mini');
  const note   = book.querySelector('.book__side-note');
  const page   = book.querySelector('.book__page');
  const count  = book.querySelector('.book__count');
  const title  = book.querySelector('.book__title');
  const body   = book.querySelector('.book__body');
  const notes  = book.querySelector('.book__notes');
  const turns  = [...book.querySelectorAll('.book__turn')];
  let at = 0;
  let opener = null;

  const render = async i => {
    at = i;
    const p = pages[i];
    count.textContent = `Page ${i + 1} of ${pages.length}`;
    title.textContent = p.title;
    [...mini.children].forEach(li => li.classList.toggle('is-here', li.dataset.page === p.id));
    note.textContent = '';                             // the marker below says it for every page
    turns[0].disabled = i === 0;
    turns[1].disabled = i === pages.length - 1;
    notes.replaceChildren();

    // core marker: the page's place on the (schematic) column, counted from the base = oldest
    const layerOrder = pages.filter(q => q.layer);     // reading order, oldest first
    const layerAt = layerOrder.indexOf(p);
    body.replaceChildren(el('p', 'book__marker mono', layerAt >= 0
      ? `Layer ${layerAt + 1} of ${layerOrder.length} · counted from the base`
      : 'Not tied to one layer in this sketch'));

    // no verified copy yet: title and marker only, no filler text
    if (p.status !== 'ready') return;

    const paras = p.paragraphs || [];
    const chars = paras.reduce((s, q) => s + (q.text || '').length, 0);
    if (paras.length > MAX_PARAS || chars > MAX_CHARS) {
      console.warn(`[past] page "${p.id}" is long for a horizon summary (${paras.length} paragraphs, ${chars} characters; aim for <= ${MAX_PARAS} / ${MAX_CHARS})`);
    }
    const refs = await refsReady();
    if (at !== i) return;                              // the reader turned on meanwhile
    const order = [];
    for (const para of paras) {
      const keys = para.refs || [];
      const ok = para.claim === false ? keys.length === 0 || usable(refs, keys) : usable(refs, keys);
      if (!ok) {
        console.warn(`[past] paragraph hidden on page "${p.id}": no usable reference (${keys.join(', ') || 'none'})`);
        continue;
      }
      const para_ = el('p', null, para.text);
      if (keys.length) {
        keys.forEach(k => { if (!order.includes(k)) order.push(k); });
        para_.append(el('sup', null, keys.map(k => order.indexOf(k) + 1).join(',')));
      }
      body.append(para_);
    }
    notes.replaceChildren(...order.map(k => {
      const r = refs[k];
      return el('li', null, `${r.authors} (${r.year ?? 'n.d.'}). ${r.title}. ${r.journal}. ${STATUS_TEXT[r.status] || r.status}.`);
    }));
  };

  const turn = dir => {
    const j = at + dir;
    if (j < 0 || j >= pages.length) return;
    if (field.reduced) { render(j); return; }
    page.classList.add('is-turning');
    setTimeout(() => { render(j); page.classList.remove('is-turning'); }, TURN_MS);
  };

  const openBook = (i, from) => {
    if (!pages.length || i < 0) return;
    opener = from || null;
    render(i);
    if (!book.open) book.showModal();
    requestAnimationFrame(() => book.classList.add('is-on'));
    title.focus({ preventScroll: true });
  };

  const closeBook = (leaving = false) => {
    if (!book.open) return;
    book.classList.remove('is-on');
    const done = () => {
      if (book.open) book.close();
      if (!leaving) opener?.focus({ preventScroll: true });
      opener = null;
    };
    if (leaving || field.reduced) done(); else setTimeout(done, 300);
  };

  book.addEventListener('cancel', e => { e.preventDefault(); closeBook(); });            // Esc: close softly
  book.querySelector('.book__close').addEventListener('click', () => closeBook());
  book.addEventListener('click', e => { if (e.target === book) closeBook(); });           // the dimmed area around it
  turns.forEach(b => b.addEventListener('click', () => turn(Number(b.dataset.turn))));
  book.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); turn(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    e.stopPropagation();                               // the world (nav.js) stays put while the book is open
  });
  ['wheel', 'touchstart', 'touchend'].forEach(t => book.addEventListener(t, e => e.stopPropagation(), { passive: true }));

  // ---- column and book pages from data/timeline.json ---------------------
  fetch('data/timeline.json', { cache: 'no-cache' })
    .then(res => res.json())
    .then(data => {
      pages = Array.isArray(data.pages) ? data.pages : [];
      const layerPages = pages.filter(p => p.layer).reverse();   // the book reads oldest first; the column shows youngest on top
      list.replaceChildren(...layerPages.map(p => {
        const b = el('button', 'core__layer');
        b.type = 'button';
        b.dataset.page = p.id;
        b.setAttribute('aria-haspopup', 'dialog');
        b.append(el('span', 'core__label', p.title));
        b.addEventListener('click', () => openBook(pages.indexOf(p), b));
        const li = el('li');
        li.append(b);
        return li;
      }));
      layers = [...list.querySelectorAll('.core__layer')];
      mini.replaceChildren(...layerPages.map(p => { const li = el('li'); li.dataset.page = p.id; return li; }));
      if (active && shape === 'core') use('core', 0);
    })
    .catch(err => console.warn('[past] data/timeline.json could not be read; the column and the book stay empty.', err));

  // ---- stage 8: travel back in time (#past/travel) ------------------------------
  const enterTravel = () => {
    if (inTravel) return;
    inTravel = true;
    field.setCrisp(false);
    field.setActiveGroup(-1);
    field.setLook(true, STACK_NODES);                 // the build-up is drawn with the strong network too
    field.setSphereAlpha(1);
    stopJourney();
    closeBook(true);
    damage.hide();
    showPhoto(false);
    if (ice) {
      if (!ice.getAttribute('src')) { ice.sizes = '(min-width: 901px) 58vw, 100vw'; ice.srcset = ice.dataset.srcset; ice.src = ice.dataset.src; }
      ice.decode().catch(() => {}).then(() => { if (inTravel) ice.classList.add('is-on'); });
    }
    realm.classList.add('is-travel');                 // the story and the button fade out (past.css)
    scroll.inert = true;
    goBack.inert = true;
    travelEl.inert = false;
    const begin = () => {
      core.classList.remove('is-on');
      core.inert = true;
      layers.forEach(b => b.classList.remove('is-here'));
      travelEl.classList.remove('is-journey');
      travel.start();
      travelEl.querySelector('[data-focus]')?.focus({ preventScroll: true });
    };
    if (!JOURNEY_ON || field.reduced || !layers.length) { begin(); return; }
    // the journey: the column comes back and lights up from today down to the oldest layer
    use('core', 0.6);
    core.inert = true;                                // look, don't click, while travelling
    travelEl.classList.add('is-journey');
    layers.forEach(b => b.classList.remove('is-here'));
    layers.forEach((b, k) => later(JOURNEY_IN + k * JOURNEY_STEP,
      () => layers.forEach((c, j) => c.classList.toggle('is-here', j === k))));
    later(JOURNEY_IN + layers.length * JOURNEY_STEP + 0.1, begin);
  };

  const leaveTravel = () => {
    if (!inTravel) return;
    inTravel = false;
    stopJourney();
    travel.stop();
    realm.classList.remove('is-travel');
    ice?.classList.remove('is-on');
    travelEl.classList.remove('is-journey');
    travelEl.inert = true;
    scroll.inert = false;
    goBack.inert = false;
    if (!active) return;                               // left for HOME: the realm handler sent the field home
    // back to the story where it was left (normally its last beat)
    shape = null;
    use(lastBeat.dataset.shape);
    if (lastBeat.dataset.shape === 'damage') damage.show(lastBeat.dataset.damage);
    setTimeout(() => goBack.focus({ preventScroll: true }), field.reduced ? 50 : 400);
  };

  document.addEventListener('place', e => {
    if (e.detail.realm !== 'past') return;
    if (e.detail.name === 'travel') enterTravel(); else leaveTravel();
  });

  // ---- arriving and leaving ------------------------------------------------
  document.addEventListener('realm', e => {
    if (e.detail.name === 'past') {
      active = true;
      lastBeat = beats[0];
      realm.classList.remove('is-end');
      field.setSphereAlpha(SPHERE_LEFT);
      damage.reset();                                  // the DNA starts fresh on every visit
      use('suspend');
    } else if (active) {
      active = false;
      shape = null;
      field.setCrisp(false);
      field.setActiveGroup(-1);
      stopJourney();
      core.classList.remove('is-on');
      core.inert = true;
      damage.hide();
      showPhoto(false);
      closeBook(true);
      if (e.detail.name === 'home') {                  // straight to Microbes: that page has already set the field
        field.setLook(false);
        field.morphHome();
        field.setSphereAlpha(1);
      }
    }
  });

  // after a resize the shapes are re-measured; the nodes simply follow
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (inTravel && !travelEl.classList.contains('is-journey')) { travel.refit(); return; }
      if (active && shape) { field.morphTo({ ...shapes[shape](), seconds: 0 }); here(); }
    }, 150);
  });
}
