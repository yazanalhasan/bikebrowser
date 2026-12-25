import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import QUESTS from '../src/renderer/game/data/quests.js';
import { getQuestBoard } from '../src/renderer/game/data/questBoard.js';
import * as questSystem from '../src/renderer/game/systems/questSystem.js';
import { pickNearestInteractTarget } from '../src/renderer/game/systems/interactPriority.js';
import {
  COMPANION_MIN_SEPARATION,
  shouldShowCompanionPrompt,
  stepCompanionPosition,
} from '../src/renderer/game/systems/companionSystem.js';

const root = new URL('../', import.meta.url);
const readSrc = (rel) => readFileSync(new URL(rel, root), 'utf8').replace(/\r\n/g, '\n');

// ── Must-fix 1: Bridge Step 6/17 Copper Ore immediate step sync ───────────────

test('Must-fix 1: mining copper ore during bridge_collapse step 6 mints sample AND advances step 6 -> 7 immediately', () => {
  assert.equal(typeof questSystem.mintCopperOreSampleAndSync, 'function', 'mintCopperOreSampleAndSync must be exported');
  const collectCopperIdx = QUESTS.bridge_collapse.steps.findIndex((s) => s.id === 'collect_copper');
  assert.ok(collectCopperIdx >= 0, 'collect_copper step exists');

  const before = {
    activeQuest: { id: 'bridge_collapse', stepIndex: collectCopperIdx },
    completedQuests: [],
    inventory: ['surface_copper'],
    observations: [],
    journal: [],
  };

  const { state: after, minted } = questSystem.mintCopperOreSampleAndSync(before);
  assert.equal(minted, true, 'should mint copper_ore_sample from surface_copper');
  assert.ok(after.inventory.includes('copper_ore_sample'), 'copper_ore_sample added to inventory');
  assert.equal(
    after.activeQuest.stepIndex,
    collectCopperIdx + 1,
    'stepIndex must immediately advance from collect_copper (6/17) to next step (7/17)',
  );

  // Idempotent & self-healing for already-stuck saves holding copper_ore_sample on step 6
  const stuckSave = {
    ...before,
    inventory: ['surface_copper', 'copper_ore_sample'],
  };
  const healed = questSystem.mintCopperOreSampleAndSync(stuckSave);
  assert.equal(healed.minted, false, 'must not double-mint copper_ore_sample');
  assert.equal(
    healed.state.inventory.filter((id) => id === 'copper_ore_sample').length,
    1,
    'must keep single copper_ore_sample',
  );
  assert.equal(
    healed.state.activeQuest.stepIndex,
    collectCopperIdx + 1,
    'already-stuck save must still advance past collect_copper',
  );
});

// ── Must-fix 2: Universal follower priority + Lake Edge dock + hotspot clearance

test('Must-fix 2a: LakeEdgeScene dock has generous radius in all modes and quest-priority metadata for both water_found_blind and buoyancy_test_passed', () => {
  const lakeSrc = readSrc('src/renderer/game/scenes/LakeEdgeScene.js');
  assert.doesNotMatch(
    lakeSrc,
    /radius:\s*isRaftDockMode\s*\?\s*95\s*:\s*55/,
    'dock interactable must keep full reachable radius (>=90) during Invisible Map too',
  );
  assert.match(
    lakeSrc,
    /questObservations:\s*\[[^\]]*buoyancy_test_passed[^\]]*water_found_blind|questObservations:\s*\[[^\]]*water_found_blind[^\]]*buoyancy_test_passed/,
    'dock interactable metadata must declare both buoyancy_test_passed and water_found_blind',
  );
  const localSrc = readSrc('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(
    localSrc,
    /questObservations/,
    'LocalSceneBase._getQuestPriorityInteractable must support questObservations array',
  );
  assert.match(
    localSrc,
    /this\.registry\.set\(\s*'worldTargetNearby'\s*,\s*Boolean\(\s*winner\s*&&\s*winner\.kind\s*!==\s*'companion'\s*\)\s*\)/,
    'LocalSceneBase must publish worldTargetNearby=true exactly when a non-companion world target wins E',
  );
  const compSrc2a = readSrc('src/renderer/game/systems/companionSystem.js');
  assert.match(
    compSrc2a,
    /registry\?\.get\?\.\('worldTargetNearby'\)\s*===\s*true/,
    'companionSystem must hide the Talk chip when worldTargetNearby is true',
  );
});

test('Must-fix 2b: world targets always beat companion on E and hide companion Talk chip', () => {
  const dock = { kind: 'prop', target: { label: 'Fishing Spot' }, dist: 70 };
  const gps = { kind: 'prop', target: { label: 'Bike GPS' }, dist: 65 };
  const exit = { kind: 'exit', target: { label: 'Exit' }, dist: 60 };
  const jamilla = { kind: 'companion', target: { id: 'jamilla' }, dist: 15 };

  assert.equal(pickNearestInteractTarget([jamilla, dock])?.kind, 'prop');
  assert.equal(pickNearestInteractTarget([jamilla, gps])?.kind, 'prop');
  assert.equal(pickNearestInteractTarget([jamilla, exit])?.kind, 'exit');

  assert.equal(
    shouldShowCompanionPrompt({ dist: 30, otherPrompting: true, now: 10000, lastTalkedAt: 0 }),
    false,
    'companion Talk chip must hide whenever any world target is in range',
  );
  const compSrc = readSrc('src/renderer/game/systems/companionSystem.js');
  assert.match(compSrc, /worldTargetNearby/, 'companionSystem must check worldTargetNearby');
});

test('Must-fix 2c: companion keeps comfortable separation and steers clear of interactable hotspots', () => {
  assert.ok(
    COMPANION_MIN_SEPARATION >= 72,
    `COMPANION_MIN_SEPARATION (${COMPANION_MIN_SEPARATION}) should be >= 72px so Jamilla does not overlap Zuzu`,
  );
  const gpsHotspot = { x: 510, y: 490, radius: 75 };
  const start = { x: 512, y: 492 };
  const zuzu = { x: 420, y: 490 };
  const next = stepCompanionPosition(start, zuzu, 500, [gpsHotspot]);
  const distBefore = Math.hypot(start.x - gpsHotspot.x, start.y - gpsHotspot.y);
  const distAfter = Math.hypot(next.x - gpsHotspot.x, next.y - gpsHotspot.y);
  assert.ok(
    distAfter > distBefore + 8,
    `companion should move away from interactable hotspot (before=${distBefore.toFixed(1)}, after=${distAfter.toFixed(1)})`,
  );
});

// ── Polish 3: Actionable Extreme Heat warning + visible heat/hydration HUD ───

test('Polish 3: extreme heat alert includes hydration level and actionable cooling/hydration cue', () => {
  const mcpSrc = readSrc('src/renderer/game/systems/MCPSystem.js');
  assert.doesNotMatch(
    mcpSrc,
    /_pushAlert\(\s*'heat_warning'\s*,\s*'Extreme heat! Seek shade or hydrate\.'/,
    'heat_warning must no longer be the bare non-actionable string',
  );
  assert.match(mcpSrc, /heatHud/, 'MCPSystem must publish heatHud state for visible HUD cue');
  const gcSrc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gcSrc, /heat-hydration-pill/, 'GameContainer must render visible heat/hydration indicator');
});

// ── Polish 4: Home Street north path clearance around Mrs. Ramirez & bike ────

test('Polish 4: Home Street north path has clear corridor around Mrs. Ramirez and her parked bike', () => {
  const layout = JSON.parse(readSrc('public/layouts/street-block.layout.json')).objects;
  const house = layout.ramirez_house_collision;
  const houseBottom = house.y + house.h / 2;
  const sidewalkY = layout.sidewalk_top.y;
  const bike = layout.ramirez_bike_icon;
  const bikeRight = bike.x + 80;
  const houseLeft = house.x - house.w / 2;

  assert.ok(
    sidewalkY - houseBottom >= 55,
    `north sidewalk clearance (${sidewalkY - houseBottom}px) should be >= 55px`,
  );
  assert.ok(
    bikeRight <= houseLeft,
    `Ramirez parked bike right edge (${bikeRight}) must clear Ramirez house left edge (${houseLeft})`,
  );
});

// ── Polish 5: Ephedra location hint aligned with actual spawn ────────────────

test('Polish 5: Toxic Knowledge Ephedra hint matches actual spawn (Desert Edge / Dog Park)', () => {
  const step = QUESTS.toxic_knowledge.steps.find((s) => s.id === 'forage_ephedra');
  assert.ok(step, 'forage_ephedra step exists');
  assert.doesNotMatch(step.hint, /dry, elevated areas/i, 'hint must not mislead players to dry elevated areas');
  assert.match(step.hint, /Desert Edge/i, 'hint should point to Desert Edge');
  assert.match(step.hint, /Dog Park/i, 'hint should point to Dog Park');
});

// ── Polish 6a: Toxic Knowledge already-holding Ephedra Stems feedback ────────

test('Polish 6a: syncForageStepWithInventoryDetailed reports auto-skipped Ephedra Stems for toast feedback', () => {
  assert.equal(typeof questSystem.syncForageStepWithInventoryDetailed, 'function', 'syncForageStepWithInventoryDetailed must be exported');
  const ephedraIdx = QUESTS.toxic_knowledge.steps.findIndex((s) => s.id === 'forage_ephedra');
  assert.ok(ephedraIdx >= 0, 'forage_ephedra step exists');
  const started = {
    activeQuest: { id: 'toxic_knowledge', stepIndex: ephedraIdx },
    completedQuests: ['desert_survival', 'medicine_balance'],
    inventory: ['ephedra_stems'],
    observations: [],
    journal: [],
  };
  const { state: after, autoCompleted } = questSystem.syncForageStepWithInventoryDetailed(started);
  const stepAfter = questSystem.getCurrentStep(after);
  assert.notEqual(stepAfter?.id, 'forage_ephedra', 'should advance past forage_ephedra');
  assert.ok(
    autoCompleted.some((entry) => entry.itemId === 'ephedra_stems'),
    'must report ephedra_stems in autoCompleted so UI can show "Already have Ephedra Stems!"',
  );
  const gcSrc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gcSrc, /Already have/, 'GameContainer must surface Already have feedback on auto-skipped forage');
});

// ── Polish 6b: StreetBlockScene Quest Complete banner clearance vs Mrs. Ramirez

test('Polish 6b: StreetBlockScene celebration checks NPC screen bounds to guarantee 0 overlap with Mrs. Ramirez', () => {
  const streetSrc = readSrc('src/renderer/game/scenes/StreetBlockScene.js');
  assert.match(
    streetSrc,
    /pickCelebrationY/,
    'StreetBlockScene celebration must compute clearance via pickCelebrationY against visible NPCs',
  );
});

// ── Polish 7a: Friend Factories unlocked subtitle ────────────────────────────

test('Polish 7a: Friend Factories subtitle updates once unlocked at >= 40 reputation', () => {
  const lockedBoard = getQuestBoard({ reputation: 20, completedQuests: [] });
  const lockedEntry = lockedBoard.locked.find((s) => s.id === 'locked_factory');
  assert.ok(lockedEntry, 'locked_factory is locked below 40 rep');
  assert.match(lockedEntry.hint, /40 reputation/i);

  const unlockedBoard = getQuestBoard({ reputation: 45, completedQuests: [] });
  const unlockedEntry = unlockedBoard.unlocked.find((s) => s.id === 'locked_factory');
  assert.ok(unlockedEntry, 'locked_factory is unlocked at >= 40 rep');
  assert.doesNotMatch(
    unlockedEntry.hint,
    /Reach 40 reputation to unlock/i,
    'unlocked Friend Factories must no longer say "Reach 40 reputation to unlock..."',
  );
});

// ── Polish 7b: Road beyond the desert Bike GPS hint ──────────────────────────

test('Polish 7b: Act 1 completion prompt tells players to use the Bike GPS post on Home Street', () => {
  const gcSrc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(
    gcSrc,
    /road beyond the desert.*Bike GPS|Bike GPS.*road beyond the desert/i,
    'Act 1 completion card must mention Bike GPS post on Home Street',
  );
});

// ── Round 2: Phone heat pill lives in the top-left HUD stack ─────────────────

test('Round 2 QA MUST: heat pill sits above the d-pad, clear of the bottom-centre exit signs, never pinned at top-14 over the Act 1 card', () => {
  const gcSrc = readSrc('src/renderer/game/GameContainer.jsx');
  const at = gcSrc.indexOf('data-testid="heat-hydration-pill"');
  assert.ok(at > 0, 'heat pill missing');
  assert.equal(gcSrc.indexOf('data-testid="heat-hydration-pill"', at + 1), -1, 'exactly one heat pill element');
  const block = gcSrc.slice(at, at + 900);
  assert.doesNotMatch(block, /top-14/, 'pill must not be pinned to the phone top-left');
  assert.match(block, /bottom-\[11\.5rem\]/, 'pill sits above the d-pad');
  assert.doesNotMatch(block, /sm:bottom-/, 'no size drops back onto the exit signs (card #535)');
  assert.match(block, /left-1\/2 -translate-x-1\/2 sm:left-3 sm:translate-x-0/, 'centred on phones, left margin from sm up');
  assert.doesNotMatch(block, /truncate/, 'pill text must not be truncated');
});

test('Round 2 QA NICE 1: GameContainer seeds heatHud from the registry on mount', () => {
  const gcSrc = readSrc('src/renderer/game/GameContainer.jsx');
  assert.match(gcSrc, /setHeatHud\(game\.registry\.get\('heatHud'\) \|\| null\)/, 'heatHud must be seeded from registry');
});

// ── Round 2 EB3 NICEs ─────────────────────────────────────────────────────────

function loadPickCelebrationY() {
  const src = readSrc('src/renderer/game/scenes/StreetBlockScene.js');
  const start = src.indexOf('  _pickCelebrationY(preferred, camHeight, phonePortrait, avoidBands = []) {');
  assert.ok(start >= 0, '_pickCelebrationY missing');
  const end = src.indexOf('\n  }\n', start);
  const body = src.slice(start, end + 4).trim();
  return new Function(`return {${body}}; `)()._pickCelebrationY;
}

test('Round 2 EB3 NICE 1: _pickCelebrationY moves the banner off an overlapping NPC band and keeps it otherwise', () => {
  const pick = loadPickCelebrationY();
  // Desktop 1280x720: preferred 122, banner spans 100..176. Mrs. Ramirez band overlaps it.
  const overlapping = [{ top: 110, bottom: 200 }];
  const moved = pick(122, 720, false, overlapping);
  assert.ok(!(moved - 22 < 200 && moved + 54 > 110), `moved banner y=${moved} must clear the NPC band`);
  // No overlap: preferred is kept.
  assert.equal(pick(122, 720, false, [{ top: 300, bottom: 420 }]), 122);
  assert.equal(pick(122, 720, false, []), 122);
  // Phone 390x844: preferred ~574 (lower band); if an NPC band covers it, pick another clear candidate.
  const phonePreferred = Math.round(844 * 0.68);
  const phoneMoved = pick(phonePreferred, 844, true, [{ top: phonePreferred - 30, bottom: phonePreferred + 60 }]);
  assert.ok(!(phoneMoved - 22 < phonePreferred + 60 && phoneMoved + 54 > phonePreferred - 30), `phone banner y=${phoneMoved} must clear the NPC band`);
});

test('Round 2 EB3 NICE 2: CopperMineScene._mintCopperOreSampleIfNeeded delegates to mintCopperOreSampleAndSync', () => {
  const src = readSrc('src/renderer/game/scenes/CopperMineScene.js');
  assert.match(src, /import\s*\{[^}]*mintCopperOreSampleAndSync[^}]*\}\s*from\s*'\.\.\/systems\/questSystem\.js'/);
  const start = src.indexOf('  _mintCopperOreSampleIfNeeded() {');
  assert.ok(start >= 0);
  const body = src.slice(start, src.indexOf('\n  }\n', start));
  assert.match(body, /mintCopperOreSampleAndSync\(st\)/, 'mine pickup handler must call mintCopperOreSampleAndSync');
  assert.match(body, /registry\.set\('gameState',\s*updated\)/, 'synced state must be written back');
  for (const call of ['this._mintCopperOreSampleIfNeeded()']) assert.ok(src.includes(call));
});
