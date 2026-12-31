/* ==========================================================================
   Projects: "Dive into ancient environments" (#past/travel) + timeline rail
   --------------------------------------------------------------------------
   PURPOSE
     Builds the case-study parts under the travel view's opening framing, and
     the timeline rail in The past, from one list: js/content/projects.js.
     A new part or result is a new entry there; this file does not change.
   GATING
     renderProjects() runs in main.js BEFORE initRefs(). Every claim
     (summary, result) is rendered as <… data-claim> with a .ref button, so
     js/lib/refs.js gates it exactly like the static claims in index.html:
     an unknown or blocked key hides the whole claim. A claim with no refs
     is not rendered at all (console warning).
   REDUCED MOTION
     Nothing moves here. The section fades in with the rest of the travel
     text (.travel__late, css/travel.css), which already honours it.
   ========================================================================== */

import { PROJECTS } from '../content/projects.js';

const pad2 = v => String(v).padStart(2, '0');

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// a claim: its text plus one ref button carrying all its keys (refs.js gates on the button)
const claimEl = (tag, cls, c, where) => {
  const refs = (c && c.refs) || [];
  if (!c || !c.text || !refs.length) {
    console.warn(`[projects] claim without a reference not rendered (${where})`);
    return null;
  }
  const e = el(tag, cls, c.text);
  e.setAttribute('data-claim', '');
  const b = el('button', 'ref');
  b.type = 'button';
  b.dataset.ref = refs.join(' ');
  e.append(' ', b);
  return e;
};

const projectItem = p => {
  const li = el('li', `project is-${p.status}`);
  li.id = `project-${p.id}`;
  const partLine = `Part ${pad2(p.part)} · ${p.place}`;

  if (p.status !== 'active') {                       // upcoming: name only, no filler
    li.append(el('p', 'project__part mono', partLine), el('p', 'project__status mono', 'Coming up'));
    return li;
  }

  // body = where the text goes: straight into the item, or, for a part with a
  // `about` text, into a block that the heading opens (js/scenes/parts.js)
  let body = li;
  if (p.about) {
    const h = el('h4', 'project__heading'), b = el('button', 'project__open');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', `project-${p.id}-details`);
    b.append(el('span', 'project__part mono', partLine));
    if (p.title)    b.append(el('span', 'project__title', p.title));
    if (p.subtitle) b.append(el('span', 'project__subtitle', p.subtitle));
    const cue = el('span', 'project__cue mono');     // the words appear through css/parts.css (open / close)
    cue.dataset.open = p.cue || 'Open';
    b.append(cue);
    h.append(b);
    body = el('div', 'project__details');
    body.id = `project-${p.id}-details`;
    body.hidden = true;
    body.append(...p.about.map(t => el('p', 'project__about', t)));
    li.append(h, body);
  } else {
    li.append(el('p', 'project__part mono', partLine));
    if (p.title)    li.append(el('h4', 'project__title', p.title));
    if (p.subtitle) li.append(el('p', 'project__subtitle', p.subtitle));
  }
  if (p.summary) {
    const s = claimEl('p', 'project__summary', p.summary, `${p.id} summary`);
    if (s) body.append(s);
  }
  if (p.investigation?.text) {
    body.append(el('p', 'project__label mono', 'Follow-up'),
                el('p', 'project__text', p.investigation.text));
  }

  body.append(el('p', 'project__label mono', 'Results'));
  const results = (p.results || [])
    .map((r, k) => claimEl('li', 'project__result', r, `${p.id} result ${k + 1}`))
    .filter(Boolean);
  if (results.length) {
    const ul = el('ul', 'project__results');
    ul.append(...results);
    body.append(ul);
  } else {
    body.append(el('p', 'project__pending mono', 'Results pending'));
  }
  return li;
};

const railItem = p => {
  const li = el('li', 'timeline-rail__part', `Part ${p.part} · ${p.place}`);
  if (p.status === 'active') { li.classList.add('is-active'); li.setAttribute('aria-current', 'step'); }
  else li.classList.add('is-soon');
  return li;
};

export function renderProjects() {
  const list = document.querySelector('.projects__list');
  const rail = document.querySelector('.timeline-rail__parts');
  if (list) list.replaceChildren(...PROJECTS.map(projectItem));
  if (rail) rail.replaceChildren(...PROJECTS.map(railItem));

  // each visit to #past/travel starts at the opening framing, not where the reader left off
  const scroller = document.querySelector('.travel__text');
  document.addEventListener('place', e => {
    if (scroller && e.detail.realm === 'past' && e.detail.name === 'travel') scroller.scrollTop = 0;
  });
}
