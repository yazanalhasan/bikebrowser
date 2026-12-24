/**
 * Foraging scenery — mount layout-driven desert plants and animals into any
 * local scene, and run the forage interaction.
 *
 * This is the carry-forward half of what used to be ~160 lines private to
 * `scenes/StreetBlockScene.js`. Splitting the neighborhood into Home Street
 * and Desert Edge needed the same flora/fauna behaviour in a second scene,
 * and copying it would have forked the foraging system per scene.
 *
 * Takes a scene as an argument; imports no scene (arc.md §4). Same shape as
 * `systems/obstacleSystem.js`, which already does this.
 *
 * Primitive declarations (arc.md §8.1):
 * - Environmental primitives consulted: none directly. Plant and animal
 *   placement comes from the scene's layout JSON, which is authored per
 *   scene; this module does not read biome or terrain and does not classify
 *   them. A terrain-aware spawn rule would belong in the ecology substrate,
 *   not here.
 * - Progression primitives updated: inventory (item grants), quest step
 *   advancement via the returned dialog `step`, and ecology observation /
 *   forage events through `systems/ecology`. No knowledge-state writes
 *   (§8.5 gating respected — this module never queries that API) and no
 *   discovery-state writes.
 * - Act 1 -> Act 3 scaling: one code path for every act and every scene. A
 *   new foraging scene is a layout file plus a `FORAGE_PLANTS` row, not a
 *   new branch (§8.2).
 */

import QUESTS from '../data/quests.js';
import { getForageItems, getForageDescription, getPickLine } from '../data/foragePlants.js';
import { itemName } from '../data/items.js';
import { decideForage, describeForageDecline } from './forageDecision.js';
import { syncForageStepWithInventory } from './questSystem.js';
import { getNpcProfile } from '../data/npcProfiles.js';
import { saveGame } from './saveSystem.js';
import {
  registerEntities,
  attachEcologyTicker,
  emitObservation,
  emitForage,
} from './ecology/index.js';
import { ECOLOGY_ASSET_KEYS } from './ecology/ecologyAssetManifest.js';
import { createWorldLabel } from '../../../game/ui/WorldLabel.js';
import { drawPlant } from '../utils/plantRenderer.js';
import { groundDepth } from '../../../game/assets/act1Art.js';
import { ART } from '../../../game/assets/act1ArtRegistry.js';

/**
 * Species that have an Act 1 cut of their own, at their display size.
 *
 * The shared ecology pack is 128x128 canvases for every creature; these
 * three are the only ones Act 1 spawns, and they are cut against the
 * human scale so a rabbit is rabbit-sized next to a coyote.
 */
const ACT1_ANIMAL_SLOT = {
  rabbit: 'jackrabbit',
  jackrabbit: 'jackrabbit',
  javelina: 'javelina',
  coyote: 'coyote',
};

/** Default visual scale for an interactive plant. */
export const INTERACTIVE_PLANT_SCALE = 1.65;

/**
 * How close Zuzu has to be before a plant or animal names itself. Tuned to
 * sit just outside the interaction radius, so the name arrives slightly
 * before the "press E" prompt does.
 */
export const NEARBY_LABEL_RADIUS = 110;

/** Tidy display name for an animal row. */
export function formatAnimalLabel(animal) {
  const bySpecies = {
    rabbit: 'Jackrabbit',
    jackrabbit: 'Jackrabbit',
    javelina: 'Javelina',
    coyote: 'Coyote',
  };
  const labelKey = animal.label?.toLowerCase?.().replace(/^desert\s+/, '');
  return bySpecies[animal.speciesId] || bySpecies[labelKey] || animal.label || animal.speciesId;
}

/**
 * Draw one plant: painted sprite if the ecology pack has art for the
 * species, else the vector fallback. Keyed by species so a species added to
 * `data/ecology.js` picks up its art with no code change.
 */
function drawPlantVisual(scene, p) {
  const plantKey = ECOLOGY_ASSET_KEYS.plants[p.species];
  const scale = p.visualScale || INTERACTIVE_PLANT_SCALE;
  if (plantKey && scene.hasArtTexture?.(plantKey)) {
    return scene.addProp(plantKey, p.x, p.y + 14, {
      displayHeight: 96 * (scale / INTERACTIVE_PLANT_SCALE),
      depth: groundDepth(p.y),
    });
  }
  const container = drawPlant(scene, p.species, p.x, p.y, { scale });
  container.setDepth(4); // background decoration, below the player (depth 6)
  return null;
}

/**
 * Mount every plant in a layout's `plants` array: visual, interaction zone
 * (which carries the proximity-gated name label), and an EcologyEntity.
 *
 * @returns {{ entities: object[], index: Map<string, object>, plants: object[] }}
 *   `index` is keyed `${species}|${x}|${y}` so the interaction handler can
 *   find the entity for the exact plant the player touched.
 */
export function mountLayoutFlora(scene, plants = [], options = {}) {
  const sceneKey = options.sceneKey || scene.getSceneKey?.() || scene.scene?.key || '';
  const mounted = [];

  for (const p of plants) {
    drawPlantVisual(scene, p);

    scene.addInteractable({
      x: p.x,
      y: p.y,
      label: p.label,
      icon: '', // no emoji — the plant art is the visual
      radius: p.radius,
      grantsItems: getForageItems(p.species),
      metadata: { type: 'plant', species: p.species },
      onInteract: () => handlePlantInteract(scene, p.species, p.label, p.x, p.y),
    });

    // No separate caption here. `addInteractable` already draws the plant's
    // name and only shows it when Zuzu is close (LocalSceneBase). The old
    // street code drew BOTH, so every plant was labelled twice — that
    // doubling is half of why the scene read as cluttered.

    mounted.push({ species: p.species, x: p.x, y: p.y });
  }

  const configs = plants.map((p, i) => ({
    id: `${sceneKey}_plant_${i}_${p.species}`,
    speciesId: p.species,
    sceneKey,
    x: p.x,
    y: p.y,
    spawnedBy: 'static',
    interactionRadius: p.radius,
    // The scene's own forage flow (`handlePlantInteract` below) is the single
    // path that puts an item in the bag. Left unset, `registerEntity` defaults
    // this from SCENE_ITEM_GRANTS and `emitForage` grants it a SECOND time —
    // one E press, two items, for every plant in the game. Still forageable,
    // so queries and the forage event stream are unchanged; it just does not
    // write inventory.
    grantsItemId: null,
    forageable: true,
  }));
  const entities = registerEntities(scene, configs);
  const index = new Map();
  for (const ent of entities) index.set(`${ent.speciesId}|${ent.x}|${ent.y}`, ent);

  scene._ecologyEntityIndex = index;
  attachEcologyTicker(scene);

  return { entities, index, plants: mounted };
}

/**
 * Mount every animal in a layout's `animals` array: sprite, proximity
 * label, and an observable (non-forageable) EcologyEntity per animal.
 */
export function mountLayoutFauna(scene, animals = [], options = {}) {
  const sceneKey = options.sceneKey || scene.getSceneKey?.() || scene.scene?.key || '';
  const labelRadius = options.labelRadius ?? NEARBY_LABEL_RADIUS;

  for (const a of animals) {
    // Prefer the Act 1 cut, which is already the size it is drawn at.
    //
    // Every animal used to come off the shared 128px ecology canvas at
    // a flat `displayHeight: 52`, so a jackrabbit and a coyote were the
    // same height on screen — in a biology game — and all of them were
    // resampled every time a scene loaded (plan 2.6 row k).
    const act1Key = ACT1_ANIMAL_SLOT[a.speciesId];
    const cut = act1Key && ART[act1Key] && scene.hasArtTexture?.(ART[act1Key])
      ? ART[act1Key]
      : null;
    const key = cut || ECOLOGY_ASSET_KEYS.animals[a.speciesId];
    if (!key) continue;
    scene.addProp(key, a.x, a.y + 12, {
      // The cut is authored at its display size, so it is drawn 1:1.
      ...(cut ? {} : { displayHeight: 52 }),
      depth: groundDepth(a.y),
    });
    createWorldLabel(scene, a.x, a.y + 34, formatAnimalLabel(a), {
      depth: 14,
      fontSize: 10,
      maxWidth: 118,
      minZoom: 0.2,
      nearRadius: labelRadius,
    });
  }

  const configs = animals.map((a, i) => ({
    id: `${sceneKey}_animal_${i}_${a.speciesId}`,
    speciesId: a.speciesId,
    sceneKey,
    x: a.x,
    y: a.y,
    spawnedBy: 'static',
    interactionRadius: a.interactionRadius,
    observable: true,
    forageable: false,
  }));
  return registerEntities(scene, configs);
}

/**
 * Display name of whoever gave the active quest, for "bring this back to X".
 * Returns null when there is no giver, so the caller can drop the sentence
 * rather than name the wrong neighbour.
 */
function activeQuestGiverName(state) {
  const quest = QUESTS[state?.activeQuest?.id];
  if (!quest?.giver) return null;
  return getNpcProfile(quest.giver)?.name || null;
}

/**
 * Is the step after the current one a conversation with the quest giver?
 *
 * Used to decide whether "bring this back to X" is true. Anything else —
 * another forage, a craft, a trip to the mine — means it is not.
 */
function nextStepIsGiverTalk(state) {
  const quest = QUESTS[state?.activeQuest?.id];
  if (!quest) return false;
  const next = quest.steps?.[(state.activeQuest.stepIndex ?? 0) + 1];
  return next?.type === 'dialogue' || next?.type === 'complete';
}

/**
 * Run a plant interaction: hand over an item if there is a reason to,
 * otherwise tell the player about the plant. Either way the ecology
 * substrate records the interaction.
 *
 * WHICH item, and why, is decided in `systems/forageDecision.js` (a quest
 * step, the active quest, an unsolved puzzle in any scene, or a free pick).
 * This function does the scene's half: inventory, sound, the line Zuzu
 * says, and the ecology events.
 */
export function handlePlantInteract(scene, species, label, plantX, plantY) {
  const state = scene.registry.get('gameState');
  const audioMgr = scene.registry.get('audioManager');
  audioMgr?.playSfx('interaction_ping');

  scene.registry.get('mcp')?.emit('FORAGE_AVAILABLE', { species, x: 0, y: 0 });

  const plantKey = `${species}|${plantX}|${plantY}`;
  const ecologyEntity = (typeof plantX === 'number' && typeof plantY === 'number')
    ? scene._ecologyEntityIndex?.get(plantKey) ?? null
    : null;

  const desc = getForageDescription(species, label);

  // Free picks are once per plant per visit. The set lives on the scene
  // instance, so walking out and back in lets the plant give again.
  if (!scene._freePicksThisVisit) scene._freePicksThisVisit = new Set();
  const decision = decideForage({
    state,
    species,
    pickedThisVisit: scene._freePicksThisVisit.has(plantKey),
  });

  if (decision.item) {
    const grantedItem = decision.item;
    let updated = { ...state, inventory: [...state.inventory, grantedItem] };
    let step = decision.advancesStep
      ? QUESTS[state.activeQuest.id].steps[state.activeQuest.stepIndex]
      : null;
    if (decision.advancesStep) {
      const synced = syncForageStepWithInventory(updated);
      if (synced !== updated) {
        updated = synced;
        step = null;
      }
    }
    scene.registry.set('gameState', updated);
    saveGame(updated);
    audioMgr?.playSfx('item_pickup');

    let text;
    if (decision.reason === 'free' || decision.reason === 'puzzle') {
      // Nobody sent him for this: he picked it himself, so say it in a
      // child's words. (A puzzle elsewhere wanting it is not a quest.)
      if (decision.reason === 'free') scene._freePicksThisVisit.add(plantKey);
      text = decision.retried
        ? `Careful around the sharp spines — nice retry! You picked ${itemName(grantedItem).toLowerCase()}. ${getPickLine(species, label)}`
        : `You picked ${itemName(grantedItem).toLowerCase()}! ${getPickLine(species, label)}`;
    } else {
      // Only promise a trip back when the very next thing really is talking
      // to the giver. It used to say "Bring this back to Mrs. Ramirez" and
      // then immediately instruct something else ("Mine copper ore..."),
      // which contradicts itself in the same breath.
      const giver = decision.advancesStep && nextStepIsGiverTalk(state)
        ? activeQuestGiverName(state)
        : null;
      const found = `Found ${grantedItem.replace(/_/g, ' ')}! ${desc}`;
      // A giver who walks with Zuzu (Jamilla) is not somewhere to go back
      // to: she is beside him.
      const giverId = QUESTS[state?.activeQuest?.id]?.giver;
      const besideHim = Boolean(scene._companions?.some((c) => c.id === giverId));
      const send = besideHim ? `Show ${giver}.` : `Bring this back to ${giver}.`;
      text = giver ? `${found}

${send}` : found;
    }

    scene.registry.set('dialogEvent', {
      speaker: 'Zuzu',
      text,
      choices: null,
      step,
    });

    if (ecologyEntity) {
      try { emitObservation(ecologyEntity, 'interact'); } catch { /* swallow */ }
      try { emitForage(ecologyEntity, 'interact'); } catch { /* swallow */ }
    }
    return;
  }

  // Nothing to hand over. Say why clearly in kid-safe words.
  const first = getForageItems(species)[0];
  const text = decision.declined
    ? describeForageDecline({
      species,
      label,
      declined: decision.declined,
      firstItemName: itemName(first),
      desc,
    })
    : desc;

  scene.registry.set('dialogEvent', {
    speaker: 'Zuzu',
    text,
    choices: null,
    step: null,
  });

  if (ecologyEntity) {
    try { emitObservation(ecologyEntity, 'interact'); } catch { /* swallow */ }
  }
}
