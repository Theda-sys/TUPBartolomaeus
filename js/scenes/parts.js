/* ==========================================================================
   Project parts: the panel that opens on the right (#past/travel)
   --------------------------------------------------------------------------
   PURPOSE
     Clicking a part's heading opens its text on the left (built by
     projects.js) and its picture here, in place of the network stack. One
     part is open at a time. Everything comes from js/content/projects.js:
       picture.kind  'isolation'  the sea-to-lake drawing (isolation.js)
                     'plate'      one still image with a credit line
                     'farming'    the four landscapes (farming.js)
     A new kind = one more function in KINDS below that returns
     { el, set(k) }; set() is called with the step number.
   BACKDROP
     While open, the #backdrop photo with data-place="<backdrop>" replaces the
     ice photo. No `backdrop` in the entry = plain black.
   STEPS
     They play through once; clicking a step takes over.
   CLOSING
     The heading again, the Close tag, or Esc (one Esc closes the part, the next one
     leaves the travel page). Leaving the page closes it too.
   REDUCED MOTION
     No play-through and no movement; the steps switch still pictures.
   ========================================================================== */

import { PROJECTS } from '../content/projects.js';
import { drawBasin } from './isolation.js';
import { drawFarming } from './farming.js';

const HOLD_S   = 3.2;     // s per step in the play-through. Lower = less time to read the line below
const DIM_OPEN = 0.12;    // field brightness behind the panel
const DIM_BACK = 0.95;    // must match DIM in travel.js

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const image = p => {
  const img = el('img');
  img.alt = p.alt;
  img.decoding = 'async';
  img.dataset.src = p.src;                               // loaded when the part is first opened
  img.width = p.width;
  img.height = p.height;
  return img;
};

const KINDS = {
  isolation: () => { const b = drawBasin(); return { el: b.svg, set: b.set }; },

  farming: () => { const f = drawFarming(); return { el: f.svg, set: f.set }; },

  plate: p => {
    const img = image(p);
    img.className = 'part__plate';
    return { el: img, set() {} };
  }
};

export function initParts(field) {
  const travel = document.querySelector('.travel');
  if (!travel) return;
  const ice = document.querySelector('.backdrop__img[data-place="ice"]');
  let current = null;                                    // the open part

  const build = project => {
    const button = document.querySelector(`#project-${project.id} .project__open`);
    const p = project.picture;
    if (!button || !p) return;
    const details = document.getElementById(button.getAttribute('aria-controls'));
    const photo = project.backdrop && document.querySelector(`.backdrop__img[data-place="${project.backdrop}"]`);
    const steps = p.steps || [];

    // ---- the panel ------------------------------------------------------------------
    const panel = el('div', `part-panel part-panel--${p.kind}`);
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', p.label);
    const pic = KINDS[p.kind](p);
    const x = el('button', 'part__close', 'Close ×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close this part');
    x.addEventListener('click', () => closeAndReturn());
    panel.append(x, pic.el);

    let timers = [];
    const stopPlay = () => { timers.forEach(clearTimeout); timers = []; };
    const line = el('p', 'part__line');
    line.setAttribute('aria-live', 'polite');
    const stepButtons = steps.map((s, k) => {
      const b = el('button', 'part__step', s.name);
      b.type = 'button';
      b.addEventListener('click', () => { stopPlay(); show(k); });
      return b;
    });
    if (steps.length) {
      const list = el('ol', 'part__steps');
      list.append(...stepButtons.map(b => { const li = el('li'); li.append(b); return li; }));
      panel.append(list, line);
    }
    const caption = el('p', 'part__caption mono', p.caption);
    if (p.licence) {
      const a = el('a', '', p.licence.name);
      a.href = p.licence.url;
      a.target = '_blank';
      a.rel = 'noopener';
      caption.append(' · ', a);
    }
    panel.append(caption);
    travel.append(panel);

    const show = k => {
      panel.dataset.phase = k;
      pic.set(k);
      if (!steps.length) return;
      line.textContent = steps[k].text;
      stepButtons.forEach((b, i) => {
        b.classList.toggle('is-here', i === k);
        if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
    };
    show(0);

    const part = {
      button,
      open() {
        show(0);
        panel.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; delete i.dataset.src; });
        details.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        panel.classList.add('is-open');
        if (photo) {
          if (!photo.getAttribute('src')) { photo.sizes = '(min-width: 901px) 58vw, 100vw'; photo.srcset = photo.dataset.srcset; photo.src = photo.dataset.src; }
          photo.decode().catch(() => {}).then(() => { if (current === part) photo.classList.add('is-on'); });
        }
        if (!field.reduced) timers = steps.slice(1).map((_, i) => setTimeout(() => show(i + 1), (i + 1) * HOLD_S * 1000));
      },
      close() {
        stopPlay();
        details.hidden = true;
        button.setAttribute('aria-expanded', 'false');
        panel.classList.remove('is-open');
        photo?.classList.remove('is-on');
      }
    };
    button.addEventListener('click', () => { if (current === part) close(); else open(part); });
  };

  const open = part => {
    current?.close();
    current = part;
    travel.classList.add('is-part');
    ice?.classList.remove('is-on');
    field.setDim(DIM_OPEN);
    part.open();
    part.button.scrollIntoView({ block: 'nearest' });    // a part above may just have closed
  };
  // leaving = the page itself is changing; past.js then sets the field and the ice photo
  const close = leaving => {
    if (!current) return;
    current.close();
    current = null;
    travel.classList.remove('is-part');
    if (!leaving) { field.setDim(DIM_BACK); ice?.classList.add('is-on'); }
  };
  const closeAndReturn = () => {
    const button = current?.button;
    close();
    button?.focus({ preventScroll: true });
  };

  PROJECTS.forEach(build);

  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !current) return;
    e.stopImmediatePropagation();                       // nav.js would leave the travel page
    closeAndReturn();
  }, true);
  document.addEventListener('place', e => { if (!(e.detail.realm === 'past' && e.detail.name === 'travel')) close(true); });
  document.addEventListener('realm', e => { if (e.detail.name !== 'past') close(true); });
}
