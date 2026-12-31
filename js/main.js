import { Field } from './engine/field.js';
import { prefersReducedMotion } from './lib/motion.js';
import { initRefs } from './lib/refs.js';
import { runLoader } from './scenes/loader.js';
import { startHome } from './scenes/home.js';
import { initNav } from './nav.js';
import { initMicrobes } from './scenes/microbes.js';
import { initPlaces } from './scenes/places.js';
import { initPast } from './scenes/past.js';
import { renderProjects } from './scenes/projects.js';
import { initParts } from './scenes/parts.js';
import { initAbout } from './scenes/about.js';

const field = new Field(document.getElementById('field'), {
  reducedMotion: prefersReducedMotion()
});
field.start();

initAbout();
renderProjects();          // before initRefs(): refs.js labels and gates the claims it adds
await initRefs();
await runLoader(field, {
  fonts: ['300 1em "Satoshi"', '400 1em "Satoshi"'],
  waits: [document.querySelector('.backdrop__img[data-place="home"]').decode()]      // ready before it fades in
});
await startHome(field);

initMicrobes(field);
initPlaces(field);
initPast(field);
initParts(field);
initNav(field);
