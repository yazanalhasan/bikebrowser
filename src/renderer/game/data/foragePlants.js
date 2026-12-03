/**
 * Forage plant content — what a plant gives and what Zuzu says about it.
 *
 * Canonical data for the foraging surface shared by every scene that
 * scatters desert plants (`systems/foragingScenery.js`). This map used to
 * live inline in `scenes/StreetBlockScene.js` as two private objects, which
 * meant a second scene with plants had to copy both. It is data, so it
 * lives here (arc.md §4: data is canonical; behavior derives from data).
 *
 * `items` is the full set of things a species can grant. Whether any of
 * them is actually granted on a given interaction is a quest-state
 * decision made in `systems/foragingScenery.js` — this file says what is
 * possible, not when.
 *
 * Species keys match `data/flora.js` `name` and the `species` field in the
 * scene layout JSON. Adding a plant to a layout needs an entry here and
 * nothing else.
 */

// `pick` is the short line said when a child picks the plant with nobody
// having asked for it ("You picked yerba mansa root! It fights germs.").
// One plain sentence about the FIRST item, which is the one a free pick
// gives. `desc` is the longer line with the proper words in it.
export const FORAGE_PLANTS = {
  mesquite: {
    pick: 'The pods are good to eat.',
    items: ['mesquite_pods', 'mesquite_wood_sample', 'bio_sample_bacteria'],
    desc: 'A mesquite tree! Its pods are nutritious and its wood makes excellent charcoal. '
      + 'Animals gather here to eat the pods. The soil around its roots is full of desert microbes.',
  },
  creosote: {
    pick: 'Its leaves fight germs.',
    items: ['creosote_leaves'],
    desc: 'Creosote bush — its resin is antimicrobial and anti-inflammatory. '
      + 'Careful: toxic in large doses!',
  },
  prickly_pear: {
    pick: 'It is sweet and full of water.',
    items: ['prickly_pear_fruit'],
    desc: 'Prickly pear cactus! The fruit is sweet and hydrating. The pads are edible too.',
  },
  barrel_cactus: {
    pick: 'It holds water, but it tastes bitter.',
    items: ['barrel_cactus_pulp'],
    desc: 'Barrel cactus — it has moisture inside but the pulp is bitter and can cause nausea.',
  },
  jojoba: {
    pick: 'The seeds hold a slippery wax.',
    items: ['jojoba_seeds'],
    desc: 'Jojoba shrub — its seeds produce a stable liquid wax. Natural sunscreen and lubricant!',
  },
  agave: {
    pick: 'Its fibers make strong rope.',
    items: ['agave_fiber', 'bio_sample_agave'],
    desc: 'Agave plant — strong fibers for rope and bandages. The sap has healing properties.',
  },
  yucca: {
    pick: 'The root makes natural soap.',
    items: ['yucca_root'],
    desc: 'Yucca — the root contains natural soap (saponins). '
      + 'Used for cleaning and surfactants for thousands of years.',
  },
  desert_lavender: {
    pick: 'The flowers smell calm and sweet.',
    items: ['desert_lavender_flowers'],
    desc: 'Desert lavender — purple flowers with a calming scent. '
      + 'Makes a soothing tea that improves focus.',
  },
  ephedra: {
    pick: 'The stems make a strong tea. Grown-ups use it with care.',
    items: ['ephedra_stems'],
    desc: 'Ephedra, also called Mormon tea. People in the Southwest have brewed the stems as a tea '
      + 'for a long time. This desert plant is a cousin of Asian ephedra, but it is not the same '
      + 'chemistry. Asian ephedra is the source of the medicine ephedrine. North American Mormon '
      + 'tea has little or none of that compound.',
  },
  yerba_mansa: {
    pick: 'It fights germs.',
    items: ['yerba_mansa_root'],
    desc: 'Yerba mansa grows near water. Its roots have been used in traditional Southwestern medicine. The root oil is a mixture of compounds, and different plants can have different mixes. Treat it with respect, and do not use more than you need.',
  },
};

/** Items a species can grant. Empty for an unknown species. */
export function getForageItems(species) {
  return FORAGE_PLANTS[species]?.items || [];
}

/** The short line for a free pick; the long description if there is none. */
export function getPickLine(species, label) {
  return FORAGE_PLANTS[species]?.pick || getForageDescription(species, label);
}

/** Zuzu's line about a species, with a plain fallback for unknown plants. */
export function getForageDescription(species, label) {
  return FORAGE_PLANTS[species]?.desc || `A ${label}.`;
}

export default FORAGE_PLANTS;
