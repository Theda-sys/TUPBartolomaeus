const REALMS = ['home', 'microbes', 'past'];
const PLACES = ['ocean', 'soil', 'human', 'cave'];

export function initNav(field) {
  const world = document.getElementById('world');
  const realms = [...document.querySelectorAll('.realm')];
  const menuLinks = [...document.querySelectorAll('.menu a')];
  const reduced = Boolean(field && field.reduced);

  let current = 'home';
  let currentPlace = null;
  let placeRealm = null;
  let lockUntil = 0;
  let touchStart = null;

  const parse = () => {
    const clean = location.hash.replace(/^#/, '');
    const [rRaw, pRaw] = clean.split('/');
    const realm = REALMS.includes(rRaw) ? rRaw : 'home';
    if (realm === 'microbes' && PLACES.includes(pRaw)) return { realm, place: pRaw };
    if (realm === 'past' && pRaw === 'travel') return { realm, place: 'travel' };
    return { realm, place: null };
  };

  const getScroller = realm => {
    if (currentPlace && realm === placeRealm) {
      const scene = document.querySelector(`.realm[data-realm="${realm}"] [data-place="${currentPlace}"] .scene__scroll`);
      if (scene) return scene;
    }
    return document.querySelector(`.realm[data-realm="${realm}"] .realm__scroll`);
  };

  // In #past/travel this used to return true always, so any wheel-up, flick
  // or ArrowUp went home. The travel text now scrolls (the project parts sit
  // below the framing), so only its own top counts.
  const atTop = realm => {
    if (current === 'past' && currentPlace === 'travel') {
      const t = document.querySelector('.realm--past .travel__text');
      return !t || t.scrollTop <= 4;
    }
    const sc = getScroller(realm);
    return !sc || sc.scrollTop <= 4;
  };

  const syncPlacesAndTravel = () => {
    document.querySelectorAll('.realm--microbes .scene').forEach(el => {
      const on = current === 'microbes' && currentPlace === el.dataset.place;
      el.classList.toggle('is-open', on);
      el.inert = !on;
    });
    const placesList = document.querySelector('.realm--microbes .places');
    if (placesList) {
      const showList = current === 'microbes' && !currentPlace;
      placesList.classList.toggle('is-on', showList);
      placesList.inert = !showList;
    }
    const travel = document.querySelector('.realm--past .travel');
    if (travel) {
      const on = current === 'past' && currentPlace === 'travel';
      travel.classList.toggle('is-open', on);
      travel.inert = !on;
    }
    document.body.dataset.place = currentPlace || '';
  };

  const go = (realm, place = null, { updateHash = true } = {}) => {
    current = REALMS.includes(realm) ? realm : 'home';
    currentPlace = place;
    placeRealm = place ? current : null;
    lockUntil = performance.now() + (reduced ? 180 : 650);

    document.body.dataset.realm = current;
    document.body.classList.toggle('is-home', current === 'home');
    field?.setMode?.(current);

    const tx = current === 'microbes' ? '100%' : '0%';
    const ty = current === 'past' ? '-100%' : '0%';
    world.style.transition = reduced ? 'opacity 180ms linear' : 'transform 1100ms var(--travel)';
    world.style.transform = `translate3d(${tx}, ${ty}, 0)`;

    for (const el of realms) {
      const active = el.dataset.realm === current;
      el.inert = !active;
    }
    for (const a of menuLinks) {
      if (a.dataset.go === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    syncPlacesAndTravel();

    document.dispatchEvent(new CustomEvent('realm', { detail: { name: current, place: currentPlace } }));
    document.dispatchEvent(new CustomEvent('place', { detail: { realm: current, name: currentPlace } }));

    const activeEl = document.querySelector(`.realm[data-realm="${current}"]`);
    if (activeEl && !activeEl.contains(document.activeElement)) {
      const target = activeEl.querySelector('h1, h2, [tabindex]') || activeEl;
      target.focus({ preventScroll: true });
    }

    if (updateHash) {
      const nextHash = place ? `#${current}/${place}` : `#${current}`;
      if (location.hash !== nextHash) history.pushState(null, '', nextHash);
    }
  };

  const routeFromHash = () => {
    const { realm, place } = parse();
    go(realm, place, { updateHash: false });
  };

  // Links & menu
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    e.preventDefault();
    const clean = href.replace(/^#/, '');
    const [rRaw, pRaw] = clean.split('/');
    const realm = REALMS.includes(rRaw) ? rRaw : 'home';
    const place = (realm === 'microbes' && PLACES.includes(pRaw)) || (realm === 'past' && pRaw === 'travel') ? pRaw : null;
    go(realm, place);
  });

  // Keyboard
  addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') {
      if (current === 'microbes' && currentPlace) return go('microbes', null);
      if (current === 'past' && currentPlace === 'travel') return go('past', null);
      if (current !== 'home') return go('home', null);
    }
    if (performance.now() < lockUntil) return;

    if (current === 'home') {
      if (e.key === 'ArrowLeft') go('microbes', null);
      if (e.key === 'ArrowDown') go('past', null);
    } else if (current === 'microbes' && e.key === 'ArrowRight') {
      go('home', null);
    } else if (current === 'past' && e.key === 'ArrowUp' && atTop('past')) {
      go('home', null);
    }
  });

  // Wheel / trackpad
  addEventListener('wheel', e => {
    if (performance.now() < lockUntil) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);

    if (current === 'home') {
      const homeRealm = document.querySelector('.realm--home');
      const atBottom = homeRealm && homeRealm.scrollHeight > homeRealm.clientHeight
        ? homeRealm.scrollTop + homeRealm.clientHeight >= homeRealm.scrollHeight - 4
        : true;
      if (absX > absY && e.deltaX < -28) go('microbes', null);
      else if (e.deltaY > 28 && atBottom) go('past', null);
      return;
    }
    if (current === 'microbes' && !currentPlace && absX > absY && e.deltaX > 36) {
      go('home', null);
    } else if (current === 'past' && e.deltaY < -36 && atTop('past')) {
      go('home', null);
    }
  }, { passive: true });

  // Touch flicks
  addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
  }, { passive: true });

  addEventListener('touchend', e => {
    if (!touchStart || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    const dt = performance.now() - touchStart.t;
    touchStart = null;
    if (dt > 450 || performance.now() < lockUntil) return;

    if (current === 'home') {
      const homeRealm = document.querySelector('.realm--home');
      const hAtBottom = homeRealm && homeRealm.scrollHeight > homeRealm.clientHeight
        ? homeRealm.scrollTop + homeRealm.clientHeight >= homeRealm.scrollHeight - 4
        : true;
      if (dx > 60 && Math.abs(dx) > Math.abs(dy)) go('microbes', null);
      else if (dy < -60 && Math.abs(dy) > Math.abs(dx) && hAtBottom) go('past', null);
    } else if (current === 'microbes' && !currentPlace && dx < -60 && Math.abs(dx) > Math.abs(dy)) {
      go('home', null);
    } else if (current === 'past' && dy > 60 && Math.abs(dy) > Math.abs(dx) && atTop('past')) {
      go('home', null);
    }
  }, { passive: true });

  addEventListener('hashchange', routeFromHash);
  addEventListener('popstate', routeFromHash);
  routeFromHash();
}