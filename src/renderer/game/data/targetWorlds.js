/**
 * Target worlds for the space capstone (CAP-D1, board card #370).
 *
 * PURE data, from docs/SPACE_CAPSTONE.md s3 and s9.1. All four worlds are
 * invented. `conditions` are a GAME scale (0 = gentle, 100 = harshest the lab
 * models), not measurements. `thriveAt` is also a game rule: the fitness a
 * culture needs on the full world to count as established. It sits above what
 * any one module reaches, so every world needs a combination. Only `realAnchor.facts` are real, each with a
 * source that was opened (checked in docs/spaceship/FACTS.md, rows W1-W6).
 */

export const CONDITION_IDS = Object.freeze(['cold', 'heat', 'thin_air', 'dim_light', 'radiation', 'salt', 'dryness', 'poor_soil']);

const deepFreeze = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(deepFreeze);
  return Object.freeze(o);
};

export const TARGET_WORLDS = deepFreeze([
  {
    id: 'ember_basin',
    name: 'Ember Basin',
    invented: true,
    difficulty: 1,
    realAnchor: {
      class: 'mars-like',
      facts: [
        {
          key: 'pressure',
          value: 6.36,
          unit: 'mb',
          source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
          opened: true,
          note: 'mean radius; varies 4.0 to 8.7 mb by season',
        },
        {
          key: 'mean_temperature',
          value: -59,
          unit: 'C',
          source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
          opened: true,
        },
        {
          key: 'co2_share',
          value: 95.1,
          unit: 'percent by volume',
          source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
          opened: true,
        },
        {
          key: 'gravity',
          value: 3.73,
          unit: 'm/s2',
          source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
          opened: true,
        },
      ],
    },
    conditions: {
      cold: 70,
      heat: 20,
      thin_air: 85,
      dim_light: 35,
      radiation: 60,
      salt: 55,
      dryness: 70,
      poor_soil: 50,
    },
    swing: false,
    thriveAt: 0.28,
    hazards: ['dust_storm'],
    nativeLife: 'none-known',
    protectionClass: 'open-with-checks',
    avoidZones: ['wet_patch_a', 'wet_patch_b'],
    dayNightMinutes: 12,
    kidText: 'Imagine a rusty plain where the air is very thin and nights are bitter cold.',
  },
  {
    id: 'saltglass',
    name: 'Saltglass',
    invented: true,
    difficulty: 2,
    realAnchor: null,
    conditions: {
      cold: 20,
      heat: 80,
      thin_air: 30,
      dim_light: 40,
      radiation: 35,
      salt: 90,
      dryness: 85,
      poor_soil: 55,
    },
    swing: false,
    thriveAt: 0.32,
    hazards: ['salt_storm'],
    nativeLife: 'none-known',
    protectionClass: 'open-with-checks',
    avoidZones: [],
    dayNightMinutes: 12,
    kidText: 'Imagine a white lakebed under a hot orange star, with salt that glitters like glass.',
  },
  {
    id: 'tidewarm',
    name: 'Tidewarm',
    invented: true,
    difficulty: 2,
    realAnchor: null,
    conditions: {
      cold: 80,
      heat: 80,
      thin_air: 20,
      dim_light: 60,
      radiation: 30,
      salt: 30,
      dryness: 40,
      poor_soil: 40,
    },
    swing: true,
    thriveAt: 0.48,
    hazards: ['flare'],
    nativeLife: 'none-known',
    protectionClass: 'open-with-checks',
    avoidZones: [],
    dayNightMinutes: 12,
    kidText: 'Imagine a world with one face always toward its star. Life can only live on the twilight band.',
  },
  {
    id: 'glass_moon',
    name: 'Glass Moon',
    invented: true,
    difficulty: 3,
    realAnchor: {
      class: 'ice-ocean moon',
      facts: [
        {
          key: 'ocean_under_ice',
          value: 'strong evidence that the moon Europa has a saltwater ocean',
          unit: 'text',
          source: 'https://science.nasa.gov/mission/europa-clipper/',
          opened: true,
          note: 'about Europa, the real moon this class borrows from',
        },
      ],
    },
    conditions: {
      cold: 90,
      heat: 5,
      thin_air: 55,
      dim_light: 95,
      radiation: 85,
      salt: 70,
      dryness: 5,
      poor_soil: 60,
    },
    swing: false,
    thriveAt: 0.1,
    hazards: ['radiation_burst'],
    nativeLife: 'unknown',
    protectionClass: 'sealed-only',
    avoidZones: [],
    dayNightMinutes: 12,
    kidText: 'Imagine a moon covered in ice, with a dark ocean hidden beneath. We cannot be sure nothing lives there, so we only look and sample.',
  },
]);

/** The world with this id, or null. */
export function getTargetWorld(id) {
  return TARGET_WORLDS.find((w) => w.id === id) || null;
}

/** All worlds in play order (a fresh array). */
export function listTargetWorlds() {
  return [...TARGET_WORLDS];
}
