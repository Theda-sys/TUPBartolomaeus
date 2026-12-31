/* ==========================================================================
   PROJECTS: the case studies behind "Dive into ancient environments"
   --------------------------------------------------------------------------
   EDIT HERE. One entry per part, in order. Adding Part 4 = adding one object
   below. The travel view (#past/travel) and the timeline rail in The past
   are both built from this list by js/scenes/projects.js, so no layout or
   scene code changes when a part or a result is added.

   FIELDS
     id             short name, used as the element id ("project-<id>")
     part           number: "Part 01" in the travel view, "Part 1" on the rail
     place          short name, shown on the rail and in the part line
     status         'active'   = the part on show (amber on the rail)
                    'upcoming' = name + "Coming up" only, nothing else rendered
     title          headline (not a claim)
     subtitle       second headline line (not a claim)
     about          [ paragraphs ] about the place or idea, no findings (optional).
                    With it, the part becomes clickable: heading always shown,
                    everything else opens on click
     cue            the words on the small plate under the heading, e.g. 'Open the lake'
     backdrop       data-place of a photo in #backdrop, index.html (optional)
     picture        what opens on the right (needs `about`); see the header of
                    js/scenes/parts.js for the kinds
     summary        { text, refs: [keys in data/references.json] }
                    A CLAIM: rendered with a ref button, so js/lib/refs.js shows
                    it only when every key is usable and hides it otherwise.
                    A claim without refs is not rendered at all.
     investigation  { text } planned work / follow-up, not a claim
     results        [ { text, refs } ... ] each one a claim, gated the same way.
                    Empty = the page says "Results pending".

   NOTE ON CLAIMS
     Text here reaches the public site. Every summary and result needs a key
     in data/references.json, checked against the paper.
   ========================================================================== */

export const PROJECTS = [
  {
    id: 'jossavannet',
    part: 1,
    place: 'Jossavannet',
    status: 'active',
    title: 'Turning trash into treasure',
    subtitle: 'Sedimentary ancient DNA (sedaDNA) chronology',
    cue: 'Open the lake',
    about: [
      'Jossavannet is a small lake on the coast of Finnmark, in northern Norway. It used to be part of the sea.',
      'When the ice sheet melted, the land it had pressed down slowly rose. The basin was lifted out of the sea and became a lake. Its mud kept a record of the change, layer by layer.'
    ],
    backdrop: 'jossavannet',
    picture: {
      kind: 'isolation',
      label: 'Jossavannet: from sea to lake, schematic',
      caption: 'Schematic · not to scale',
      steps: [               // exactly three, in this order: js/scenes/isolation.js draws one picture for each
        { name: 'Marine',     text: 'The basin is part of the sea. Marine silt and mud settle on its floor.' },
        { name: 'Brackish',   text: 'The land rises. Only high tides still reach over the sill, and the water turns brackish.' },
        { name: 'Freshwater', text: 'The basin is cut off from the sea. It is a lake now, and freshwater mud settles on top.' }
      ]
    },
    summary: {
      text: 'Laine, Foote et al. (Current Biology, 2024) extracted stickleback DNA from ~25 g bulk sediment layers across Jossavannet’s marine, brackish, and freshwater phases (~12.9 ka BP), showing large-effect freshwater alleles (EDA, WNT7B, MUC5B) rose during the brackish transition before complete isolation while most other genomic regions initially retained marine variants.',
      refs: ['laine2024']
    },
    investigation: {
      text: 'Extract prokaryotic reads from the paper’s dataset to investigate how microbes respond to change.'
    },
    results: []             // add { text, refs: ['key'] } entries as results come in
  },
  {
    id: 'caves',
    part: 2,
    place: 'Ancient caves',
    status: 'active',
    title: 'Layers in an Arctic cave',
    subtitle: 'Arne Qvamgrotta, northern Norway',
    cue: 'Open the cave',
    // Everything below comes from the published paper (Walker et al. 2025, abstract and
    // introduction). Published findings only.
    about: [
      'Arne Qvamgrotta is part of a cave system in Kjøpsvik, in northern Norway. Sand, gravel and boulders were laid down here in layers, and some of the layers hold bones.'
    ],
    picture: {
      kind: 'plate',
      label: 'Photo of the sediment layers in Arne Qvamgrotta',
      src: 'assets/img/cave-arne-qvamgrotta.jpg', width: 934, height: 620,
      alt: 'Pale and brown layers of sediment between dark cave walls, with boulders in front and a one-metre scale bar.',
      caption: 'Sediment layers, scale 1 m · Photo: Walker et al. 2025, PNAS, Fig. 1B',
      licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }
    },
    summary: {
      text: 'The bones are about 75,000 years old. They belong to mammals, birds and fish that lived along a cold Arctic coast.',
      refs: ['walker2025']
    },
    results: []
  },
  {
    id: 'farming',
    part: 3,
    place: 'Farming & soil health',
    status: 'active',
    title: 'Could microbes reveal change before we see it?',   // the question on Theda's drawing
    subtitle: 'From the first people to intensive farming',
    cue: 'Open the landscape',
    // Keep this part general.
    about: [
      'People arrive, clear the first fields, build villages, and farm more and more of the land. Each step changes the soil.',
      'Microbes live in that soil. This part asks what they can tell us about the change.'
    ],
    picture: {
      kind: 'farming',
      label: 'One landscape changing through farming, schematic',
      caption: 'Schematic, not data · after a drawing by Theda Bartolomaeus',
      steps: [               // exactly four, in this order: js/scenes/farming.js draws one landscape for each
        { name: 'Before farming', text: 'Forest around a lake. The first people arrive.' },
        { name: 'First fields', text: 'Part of the forest is cleared for the first small fields.' },
        { name: 'Bronze Age', text: 'People live in huts next to their fields.' },
        { name: 'Intensive farming', text: 'Large ploughed fields cover the land, and little forest is left.' }
      ]
    },
    results: []
  }
];
