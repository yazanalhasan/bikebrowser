/**
 * Save system — localStorage-backed persistence.
 *
 * Uses a versioned schema so future milestones can migrate cleanly.
 * No Electron APIs required — works in any browser.
 *
 * Save shape (v1):
 * {
 *   version: 1,
 *   player: { x, y, scene },
 *   inventory: string[],           // item ids
 *   completedQuests: string[],     // quest ids
 *   activeQuest: { id, stepIndex } | null,
 *   upgrades: string[],            // upgrade item ids the player has unlocked
 *   journal: string[],             // freeform log entries
 *   timestamp: ISO string
 * }
 */

import { getDiscoveryState, loadDiscoveryState } from './discoverySystem.js';
import { setQuizSalt } from './quiz/quizOrder.js';
import { migrateActiveQuest, QUEST_DATA_VERSION } from './questSteps.js';
import { emptyCarBuild } from './carModel.js';
import { emptyPlaneState, migratePlaneFields } from './planeProgress.js';
import { emptyShipSaveFields, migrateShipFields } from './shipProgress.js';
import { migrateBoatFields } from './boatProgress.js';
import { remapLegacyPosition } from '../data/neighborhoodLayout.js';

const SAVE_KEY = 'bikebrowser_game_save';
const CURRENT_VERSION = 9;

/**
 * Map retired scene keys to the live scene that replaced them.
 *
 * Applied in `loadGame` after every version migration, not inside one:
 * a save can name a retired key at ANY version. v6 saves predate the
 * rename, and saves written while the west-edge bug was live (MUST 0.15)
 * are already at v7 with `scene: 'NeighborhoodScene'` in them. Keying
 * this off the version number is what let those through.
 */
const SCENE_MIGRATION = {
  GarageScene: 'ZuzuGarageScene',
  NeighborhoodScene: 'OverworldScene',
};

function defaultSave() {
  // The salt is set HERE, not only on the load-an-existing-save path.
  // loadGame returns a default save early for a child who has never
  // played, and that path never seeded the shuffle: every first
  // session in the world got the same answer order, and it changed
  // under him on his second session.
  const saveId = newSaveId();
  setQuizSalt(saveId);
  return {
    saveId,
    version: CURRENT_VERSION,
    player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
    inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
    completedQuests: [],
    activeQuest: null,
    upgrades: [],
    zuzubucks: 0,
    reputation: 0,
    hasSeenOnboarding: false,
    journal: ['Zuzu\'s adventure begins! Check out the garage and head outside.'],
    gameSettings: {
      speechEnabled: true,
      autoSpeak: true,
      speechRate: 0.9,
      complexityMode: 'adaptive', // 'adaptive' | 'starter' | 'guided' | 'builder' | 'advanced'
      mensaMode: false,
    },
    // Engineering progression
    chapter: 'bike_phase', // 'bike_phase' | 'battery_phase' | 'ebike_phase'
    materials: {},          // { [materialId]: count } — raw + produced materials
    builds: {
      bike: null,           // serialized system graph (or null if not started)
      battery: null,
      ebike: null,
    },
    factories: {},          // { [friendId]: Factory | null }
    knowledge: {
      unlocked: [],
      discoveries: [],
    },
    skills: {
      mechanic: 1,
      electrical: 0,
      chemistry: 0,
      engineering: 0,
      biology: 0,
    },
    bio: {
      samples: [],      // collected biological samples
      extracted: [],     // extracted DNA/RNA/protein materials
      constructs: [],    // engineered DNA constructs
      organisms: [],     // active engineered organisms
      productions: [],   // bio-production outputs
    },
    knownRecipes: ['healing_salve', 'energy_cake', 'hydration_jelly'],
    knownWorkbenchRecipes: [],
    language: {
      regions: {},       // { [regionId]: { xp, rank, terms } }
      activeRegion: null,
      settings: {
        transliterationVisible: true,
        pronunciationHints: true,
        autoAudioPlayback: false,
        microphoneEnabled: false,
        displayMode: 'dual',
      },
    },
    sideQuests: {},        // { [questId]: { id, stepIndex, completed } }
    solvedChallenges: [],  // embedded challenge IDs solved in sub-scenes
    solvedCognitiveQuests: [],
    pendingCognitive: null,
    cognitiveProfile: {
      patternSkill: 0.5,
      spatialSkill: 0.5,
      logicSkill: 0.5,
      optimizationSkill: 0.5,
      sequenceSkill: 0.5,
    },
    cognitiveUnlocks: [],
    cognitiveStats: {
      solved: 0,
      attempts: 0,
      byType: {},
    },
    cognitiveAnswers: [],
    worldMap: {            // world map exploration state
      lastVisited: null,
      visitCount: {},
    },
    carBuild: emptyCarBuild(), // car quests, body shape, frame (v9)
    boatBuild: { quests: {} },
    spaceship_power: null,     // the voltage lesson result, for the spaceship (v9)
    plane: emptyPlaneState(),  // airplane quests (systems/planeProgress.js)
    spaceship_thrust: null,    // airplane lesson results, for the spaceship
    ...emptyShipSaveFields(), // spaceship (systems/shipProgress.js)
    solvedObstacles: [],   // obstacle/puzzle IDs that have been solved
    milestones: {
      completed: [],       // milestone IDs
      completedAt: {},     // { [milestoneId]: timestamp }
      unlocked: [],        // system/feature IDs unlocked by rewards
      currentPhase: 1,     // highest phase with a completed milestone
    },
    // Materials Lab — density-measurement loop (v6).
    // Each entry: { id, name, massGrams, recordedAt }. Driven by the scale
    // station in MaterialLabScene; consumed by densitySlate, densityChart,
    // questTemplating ({massTable}), and MaterialLogEntry in the Notebook.
    materialLog: [],
    // UTM material knowledge cache. Each key is a material id with measured
    // yield/ultimate/failure behavior, written by MaterialLabScene and reused
    // by later engineering quests.
    materialKnowledge: {},
    // Player-derived answers (e.g. lightestMaterial chosen via density slate
    // auto-fill). Distinct from observations because these are *values*, not
    // boolean flags. v6.
    derivedAnswers: {},
    // Append-only observation flags. v6 vocabulary additions:
    //   'volume_known' — clicked the calipers / coupon
    //   'masses_measured' — recorded all 3 sample masses
    //   'densities_calculated' — used the slate auto-fill
    observations: [],
    // Mining & resources
    minedResources: {},      // { [rawMaterialId]: count }
    miningToolLevel: 0,      // 0=hand, 1=pickaxe, 2=drill, 3=rig
    miningStats: {
      totalMined: 0,
      totalRefined: 0,
      regionsVisited: [],
    },
    // World map discovery (fog of war). Sparse by design — empty default.
    // See systems/discoverySystem.js for the canonical shape.
    discovery: {
      tiles: [],
      width: 0,
      height: 0,
      tile: 32,
    },
    timestamp: new Date().toISOString(),
  };
}

/** Migrate from v1 → v2 (add zuzubucks, reputation, onboarding flag). */
function migrateV1toV2(data) {
  return {
    ...data,
    version: 2,
    zuzubucks: data.zuzubucks ?? 0,
    reputation: data.reputation ?? 0,
    hasSeenOnboarding: data.hasSeenOnboarding ?? false,
  };
}

/** Migrate from v2 → v3 (scene key migration to layered architecture). */
function migrateV2toV3(data) {
  const scene = data.player?.scene;
  const newScene = (scene && SCENE_MIGRATION[scene]) || scene;
  return {
    ...data,
    version: 3,
    player: {
      ...data.player,
      scene: newScene || 'ZuzuGarageScene',
    },
  };
}

/** Migrate from v3 → v4 (add milestone engine state). */
function migrateV3toV4(data) {
  return {
    ...data,
    version: 4,
    milestones: data.milestones ?? {
      completed: [],
      completedAt: {},
      unlocked: [],
      currentPhase: 1,
    },
  };
}

/**
 * Migrate from v4 → v5: Synthesize copper_ore_sample for players soft-locked
 * on bridge_collapse step 6.
 *
 * Bug context: bridge_collapse step 6 (collect_copper) requires
 * copper_ore_sample, granted only by MountainScene (originally locked
 * behind quest completion — circular). CopperMineScene grants
 * surface_copper/deep_copper which the side-quest uses, but the main-
 * quest band-aid only triggers on scene entry. Players who somehow have
 * mine copper but never entered CopperMineScene with the bridge_collapse
 * step active end up stuck. Synthesize the canonical item if mine copper
 * is present.
 *
 * Idempotent: only fires when activeQuest is bridge_collapse step 5
 * (stepIndex; 0-indexed for "step 6"), inventory has mine copper but
 * lacks the canonical item. Re-running on the migrated state is a no-op
 * because hasCanonical will be true.
 */
// The index below is frozen: it describes the bridge_collapse step layout
// as it stood at save version 4, which cannot change retroactively. Live
// code must ask by step id instead (systems/questSteps.js).
function migrateV4toV5(data) {
  const aq = data.activeQuest;
  const inv = data.inventory || [];
  const hasMineCopper = inv.includes('surface_copper') || inv.includes('deep_copper');
  const hasCanonical = inv.includes('copper_ore_sample');
  const matchesSoftLock =
    aq && aq.id === 'bridge_collapse' && aq.stepIndex === 5 && hasMineCopper && !hasCanonical;
  if (matchesSoftLock) {
    return {
      ...data,
      version: 5,
      inventory: [...inv, 'copper_ore_sample'],
    };
  }
  return {
    ...data,
    version: 5,
  };
}

/**
 * Migrate from v5 → v6: Initialize the Materials-Lab density-measurement
 * pipeline fields (`materialLog`, `derivedAnswers`). Existing observations
 * stay as-is. Idempotent — no-op for saves that already have the fields.
 *
 * Vocabulary additions to state.observations (handled at write-time, not
 * here): 'volume_known', 'masses_measured', 'densities_calculated'.
 */
function migrateV5toV6(data) {
  return {
    ...data,
    version: 6,
    materialLog: Array.isArray(data.materialLog) ? data.materialLog : [],
    derivedAnswers:
      data.derivedAnswers && typeof data.derivedAnswers === 'object'
        ? data.derivedAnswers
        : {},
  };
}

/**
 * Migrate v6 → v7: carry the quest step id, not just its number.
 *
 * Inserting `weigh_samples` into bridge_collapse moved every step after it
 * by one. A save holding only a number therefore pointed at the wrong
 * step — on the build step it pointed at the quiz. `migrateActiveQuest`
 * walks the number past every insertion and stamps the id, so the next
 * insertion needs no migration at all.
 */
function migrateV6toV7(data) {
  return {
    ...data,
    version: 7,
    questDataVersion: QUEST_DATA_VERSION,
    activeQuest: migrateActiveQuest(data.activeQuest, data.questDataVersion || 0),
  };
}

/**
 * v7 -> v8: the companion called Lina is now called Jamilla, and her id
 * changed with her name (owner decision, 2026-11-29).
 *
 * The only thing a save holds about her is `companions.lina.met`, set
 * when the child first talks to her on the street. Without this step a
 * child who had already met her would find she no longer follows into
 * the desert until they talked to her again. The record moves to
 * `companions.jamilla`; a save that already has one keeps it. Nothing
 * else in the save is touched. Safe to run twice.
 */
export function migrateV7toV8(data) {
  const out = { ...data, version: 8 };
  const companions = data?.companions;
  if (companions && typeof companions === 'object' && 'lina' in companions) {
    const { lina, ...rest } = companions;
    out.companions = 'jamilla' in rest ? rest : { ...rest, jamilla: lina };
  }
  return out;
}

/**
 * v8 -> v9: the car build fields. Nothing older is touched, and a save that
 * somehow already has them keeps them.
 */
export function migrateV8toV9(data) {
  return {
    ...data,
    version: 9,
    carBuild: data.carBuild ?? emptyCarBuild(),
    spaceship_power: data.spaceship_power ?? null,
  };
}

/**
 * A fresh id for a save.
 *
 * Only ever used as a seed, never as a secret, so a timestamp and a
 * few random digits are plenty.
 */
function newSaveId() {
  const rand = Math.floor(Math.random() * 1e9).toString(36);
  return `save-${Date.now().toString(36)}-${rand}`;
}

/** Read save from localStorage, or return defaults. */
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();

    const data = JSON.parse(raw);

    if (typeof data.version !== 'number' || data.version < 1) {
      return defaultSave();
    }

    // Run migrations
    let migrated = data;
    if (migrated.version === 1) migrated = migrateV1toV2(migrated);
    if (migrated.version === 2) migrated = migrateV2toV3(migrated);
    if (migrated.version === 3) migrated = migrateV3toV4(migrated);
    if (migrated.version === 4) migrated = migrateV4toV5(migrated);
    if (migrated.version === 5) migrated = migrateV5toV6(migrated);
    if (migrated.version === 6) migrated = migrateV6toV7(migrated);
    if (migrated.version === 7) migrated = migrateV7toV8(migrated);
    if (migrated.version === 8) migrated = migrateV8toV9(migrated);

    // A retired scene key is rewritten at every version, including the
    // current one — see SCENE_MIGRATION. Without this a v7 save written
    // while the west-edge bug was live reopened the retired scene, and
    // walking out of it wrote the same key straight back.
    const savedScene = migrated.player?.scene;
    if (savedScene && SCENE_MIGRATION[savedScene]) {
      migrated = {
        ...migrated,
        player: { ...migrated.player, scene: SCENE_MIGRATION[savedScene] },
      };
    }

    // Only the outdoor map of saves older than version 3 could hold
    // screen-sized coordinates. Anything newer is already in world pixels.
    if (data.version < 3 && data.player?.scene === 'NeighborhoodScene') {
      migrated = { ...migrated, player: { ...migrated.player, ...remapLegacyPosition(data.player) } };
    }

    // Airplane fields: added at any version, so no version bump is needed.
    migrated = migratePlaneFields(migrated);
    // Spaceship fields: added at any version, so no version bump is needed.
    migrated = migrateShipFields(migrated);
    migrated = migrateBoatFields(migrated);

    // Fill any fields that may be missing from older saves.
    const merged = {
      ...defaultSave(),
      ...migrated,
      version: CURRENT_VERSION,
    };

    // A stable id for this save, minted once and kept. The quiz
    // shuffle is seeded from it (owner's MUST, 2026-11-28) so two
    // children get different answer orders and one child gets the
    // same order every time he opens the question. Filled in here
    // rather than in a version migration because a save at ANY
    // version can be missing it.
    if (!merged.saveId) merged.saveId = newSaveId();

    // The Dog Park fence used to use up the wrench. Every child starts with
    // it and nothing else removes it, so a mended fence without one is that bug.
    if (merged.solvedObstacles?.includes('broken_fence') && !merged.inventory?.includes('wrench')) {
      merged.inventory = [...(merged.inventory || []), 'wrench'];
    }
    setQuizSalt(merged.saveId);

    // Hydrate the discovery module from the merged save. Older saves without
    // a `discovery` field fall through to the default empty payload above,
    // which loadDiscoveryState resolves to an empty Set.
    try {
      loadDiscoveryState(merged.discovery);
    } catch {
      // Never let a discovery hydrate failure break the entire load.
    }

    return merged;
  } catch {
    return defaultSave();
  }
}

/** Persist full save object. */
export function saveGame(state) {
  try {
    // Pull live discovery state from the module so callers don't have to
    // remember to copy it into `state` before saving. If the discovery
    // module hasn't been initialized this run, getDiscoveryState() returns
    // an empty payload — harmless.
    let discovery;
    try {
      discovery = getDiscoveryState();
    } catch {
      discovery = state?.discovery ?? { tiles: [], width: 0, height: 0, tile: 32 };
    }

    const data = {
      ...state,
      discovery,
      version: CURRENT_VERSION,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Check whether a save exists in localStorage. */
export function hasSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    return typeof data === 'object' && data !== null && typeof data.version === 'number';
  } catch {
    return false;
  }
}

/** Wipe save (e.g. "New Game"). */
export function resetGame() {
  localStorage.removeItem(SAVE_KEY);
  return defaultSave();
}
