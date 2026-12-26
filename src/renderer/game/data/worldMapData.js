import { evaluateAct1 } from '../systems/act1Progress.js';
import QUESTS from './quests.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';

/**
 * World Map Data — defines explorable regions and locations beyond the neighborhood.
 *
 * Quest for Glory-style world expansion. Each location is an optional sub-scene
 * that offers unique materials, knowledge, and side quests without blocking
 * main progression.
 *
 * Structure:
 *   region → contains multiple locations
 *   location → links to a Phaser sub-scene (entryScene)
 *
 * Regions unlock progressively as the player builds reputation and completes quests.
 */

// ── Regions ─────────────────────────────────────────────────────────────────

export const REGIONS = {
  arizona_desert: {
    id: 'arizona_desert',
    name: 'Arizona Desert',
    description: 'The Sonoran Desert surrounding the neighborhood — plants, mines, and waterways.',
    icon: '🏜️',
    iconArt: ART.map_desert,
    mapPos: { x: 0.5, y: 0.5 },  // normalized position on world map (0-1)
    unlockReq: null,               // always available
  },
  // Future regions (placeholder — not implemented yet)
  mountain_range: {
    id: 'mountain_range',
    name: 'Superstition Mountains',
    description: 'Rugged peaks with rare minerals and ancient trails.',
    icon: '⛰️',
    iconArt: ART.map_mountain,
    mapPos: { x: 0.8, y: 0.2 },
    unlockReq: { reputation: 50, questsAny: ['bridge_collapse'] },
    educationalDomain: 'force and gravity on an incline',
  },
  wider_earth: {
    id: 'wider_earth',
    name: 'Beyond the Desert',
    description: 'The road out of the neighborhood. Same tools, a bigger map.',
    icon: '🗺️',
    iconArt: ART.map_road,
    mapPos: { x: 0.15, y: 0.15 },
    unlockReq: { act1Complete: true },
    educationalDomain: 'systems thinking — tools travel with you',
  },
};

// ── Locations ───────────────────────────────────────────────────────────────

export const WORLD_LOCATIONS = {
  desert_foraging: {
    id: 'desert_foraging',
    name: 'Sonoran Foraging Grounds',
    description: 'Rich desert ecosystem — harvest plants, manage water, learn ethnobotany.',
    icon: '🌵',
    iconArt: ART.map_desert,
    region: 'arizona_desert',
    type: 'resource',          // resource | material | biology | exploration
    difficulty: 1,
    entryScene: 'DesertForagingScene',
    mapPos: { x: 0.3, y: 0.4 },
    unlockReq: null,           // always available as first sub-scene
    rewards: ['fibers', 'resins', 'solvents', 'ethnobotany_knowledge'],
    travelTime: 'Short ride',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },

  copper_mine: {
    id: 'copper_mine',
    name: 'Abandoned Copper Mine',
    description: 'An old mine with exposed copper veins — learn about conductivity and materials science.',
    icon: '⛏️',
    iconArt: ART.map_mine,
    region: 'arizona_desert',
    type: 'material',
    difficulty: 2,
    entryScene: 'CopperMineScene',
    mapPos: { x: 0.7, y: 0.3 },
    // Either repair quest: "The Bridge That Broke" only needs chain_repair
    // and sends the child here for copper.
    unlockReq: { reputation: 15, questsAny: ['flat_tire_repair', 'chain_repair'] },
    rewards: ['copper_ore', 'wire_samples', 'conductivity_knowledge'],
    travelTime: 'Medium ride',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },

  salt_river: {
    id: 'salt_river',
    name: 'Salt River Basin',
    description: 'A desert waterway teeming with life — study fluid dynamics and ecological balance.',
    icon: '🏞️',
    iconArt: ART.map_lake,
    region: 'arizona_desert',
    type: 'biology',
    difficulty: 2,
    entryScene: 'SaltRiverScene',
    mapPos: { x: 0.5, y: 0.7 },
    unlockReq: { reputation: 20, questsAny: ['chain_repair', 'desert_healer'] },
    rewards: ['organic_compounds', 'microbial_samples', 'fluid_dynamics_knowledge'],
    travelTime: 'Long ride',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },

  dry_wash: {
    id: 'dry_wash',
    name: 'Dry Wash Bridge',
    description:
      'A flash-flood arroyo with broken bridge remnants — the bridge-building site.',
    icon: '🏜️',
    iconArt: ART.map_desert,
    region: 'arizona_desert',
    type: 'exploration',
    difficulty: 1,
    entryScene: 'DryWashScene',
    mapPos: { x: 0.5, y: 0.55 },
    // Active-or-completed: bridge_collapse's build_bridge step has
    // step.scene === 'DryWashScene', so the player must be able to
    // travel here while the quest is still active. Plain questsAny
    // (completed-only) would lock the destination behind the very
    // quest that sends them there.
    unlockReq: { questsAnyOrActive: ['bridge_collapse'] },
    rewards: ['bridge_construction_knowledge'],
    travelTime: 'Short ride',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },

  wider_earth_gate: {
    id: 'wider_earth_gate',
    name: 'Road Beyond the Desert',
    description: 'The bike can leave the neighborhood. Act 2 is the next journey.',
    icon: '🗺️',
    iconArt: ART.map_road,
    region: 'wider_earth',
    type: 'exploration',
    difficulty: 1,
    entryScene: null,
    ceremony: true,
    ceremonyText:
      'The wider map is open. Your bike rolls, the bridge holds, and you tested materials instead of guessing. Neighbors trust you. The next lands are Act 2 — same tools, new places.',
    // Far corner, deliberately. At (0.18, 0.18) this sat under the
    // Neighborhood home marker, whose hit zone is ~150x86 centred on
    // (0.15, 0.20) — so the labels smeared together and clicking the
    // ceremony icon sent the child home instead of ending Act 1. Only
    // the top few pixels were actually clickable.
    mapPos: { x: 0.85, y: 0.78 },
    unlockReq: { act1Complete: true },
    educationalDomain: 'systems thinking — tools travel with you',
    rewards: ['regional_travel'],
    travelTime: 'The next journey',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },

  // Act 2, Mexico & Andes, slice 1. arc.md section 3.1: the finished e-bike
  // is what opens this road, so travel needs the e-bike proven at the bench
  // (state.ebike.proven) as well as Act 1 complete.
  andes_altiplano: {
    id: 'andes_altiplano',
    name: 'Altiplano Cooperative',
    description: 'A high-plain cooperative in the Andes. Greet people in their languages, read the cold-pack records, ride the e-bike to the brine ponds.',
    icon: '⛰️',
    iconArt: ART.altiplano_badge,
    region: 'wider_earth',
    type: 'resource',
    difficulty: 2,
    entryScene: 'AltiplanoScene',
    mapPos: { x: 0.88, y: 0.5 },
    unlockReq: { act1Complete: true, ebikeProven: true },
    lockHint: 'Finish Act 1 and prove your e-bike at the garage bench to ride this road.',
    educationalDomain: 'batteries in cold thin air, energy budgeting, courtesy and trust',
    rewards: ['brine_sample_andes', 'silver_ore_andes', 'quinoa_grain'],
    travelTime: 'A long e-bike ride',
    travelIcon: '🚲',
    travelIconArt: ART.map_travel_bike,
  },
};

// ── Helper Functions ────────────────────────────────────────────────────────

/** Get all locations in a region. */
export function getLocationsByRegion(regionId) {
  return Object.values(WORLD_LOCATIONS).filter(l => l.region === regionId);
}

/** Get all unlocked regions for a given game state. */
export function getUnlockedRegions(state) {
  return Object.values(REGIONS).filter(r => isRegionUnlocked(r.id, state));
}

/** Check if a region is unlocked. */
export function isRegionUnlocked(regionId, state) {
  const region = REGIONS[regionId];
  if (!region || !region.unlockReq) return true;
  const req = region.unlockReq;
  const completed = state?.completedQuests || [];
  const activeId = state?.activeQuest?.id;
  if (req.reputation && (state?.reputation || 0) < req.reputation) return false;
  if (req.questsAny && !req.questsAny.some(q => completed.includes(q))) return false;
  if (req.questsAnyOrActive
      && !req.questsAnyOrActive.some(q => completed.includes(q) || q === activeId)) {
    return false;
  }
  if (req.act1Complete && !evaluateAct1(state).complete) return false;
  return true;
}

/** Check if a specific location is unlocked. */
export function isLocationUnlocked(locationId, state) {
  const loc = WORLD_LOCATIONS[locationId];
  if (!loc) return false;
  // Region must be unlocked first
  if (!isRegionUnlocked(loc.region, state)) return false;
  if (!loc.unlockReq) return true;
  const req = loc.unlockReq;
  const completed = state?.completedQuests || [];
  const activeId = state?.activeQuest?.id;
  if (req.reputation && (state?.reputation || 0) < req.reputation) return false;
  if (req.questsAny && !req.questsAny.some(q => completed.includes(q))) return false;
  // questsAnyOrActive — mirrors sceneRegistry.isSceneUnlocked. Breaks
  // circular locks where a quest's step targets a scene whose unlockReq
  // is the same quest.
  if (req.questsAnyOrActive
      && !req.questsAnyOrActive.some(q => completed.includes(q) || q === activeId)) {
    return false;
  }
  if (req.questsAll) {
    for (const q of req.questsAll) { if (!completed.includes(q)) return false; }
  }
  if (req.act1Complete && !evaluateAct1(state).complete) return false;
  if (req.ebikeProven && state?.ebike?.proven !== true) return false;
  return true;
}

/**
 * What a child reads on tapping a padlock: only the requirements still
 * missing, with quests named by title rather than save-data id.
 */
export function describeLock(loc, state) {
  const req = loc.unlockReq || {};
  const completed = state?.completedQuests || [];
  const activeId = state?.activeQuest?.id;
  const titles = (ids) => ids.map(id => `"${QUESTS[id].title}"`).join(' or ');
  const hints = [];
  if (req.reputation && (state?.reputation || 0) < req.reputation) {
    hints.push(`Need ${req.reputation} reputation (you have ${state?.reputation || 0}).`);
  }
  if (req.questsAny && !req.questsAny.some(q => completed.includes(q))) {
    hints.push(`Finish ${titles(req.questsAny)}.`);
  }
  if (req.questsAnyOrActive
      && !req.questsAnyOrActive.some(q => completed.includes(q) || q === activeId)) {
    hints.push(`Start ${titles(req.questsAnyOrActive)}.`);
  }
  if (loc.lockHint) hints.push(loc.lockHint);
  return `${loc.name} is locked. ${hints.join(' ') || 'Keep exploring!'}`;
}

/** Get all locations with unlock status for map display. */
export function getWorldMapStatus(state) {
  return Object.values(WORLD_LOCATIONS).map(loc => ({
    ...loc,
    unlocked: isLocationUnlocked(loc.id, state),
    regionUnlocked: isRegionUnlocked(loc.region, state),
  }));
}
