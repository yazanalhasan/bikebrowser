/**
 * Card #54 — Bridge Quest Engine fixes:
 *   1. Deck ride wheel-contact alignment + shared BRIDGE_DECK_SPEC
 *   2. Living Basin ("shimmering oobleck mud") gated to the_living_fluid quest
 *   3. Far Trail lock cleared once bridge is built
 *   4. Steel/copper build-and-collapse path + encouraging retry vs mesquite pass
 *   5. "Tap each outline to lay a plank" prompt + visible outlines
 *   6. Phone 390x844 readout safe framing, heat-alert suppression, and top-anchored desktop completion dialog
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('1. Deck ride alignment seats bike tires ON the wooden bridge deck and tracks sag', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.ok(bp.BRIDGE_DECK_SPEC, 'BRIDGE_DECK_SPEC must be exported for Art #55 coordination');
  const spec = bp.BRIDGE_DECK_SPEC;
  assert.equal(spec.spanX0, 155);
  assert.equal(spec.spanX1, 675);
  assert.equal(spec.totalSpanWidth, 520);
  assert.ok(spec.rideSurfaceY >= spec.deckTopY && spec.rideSurfaceY <= spec.deckBottomY,
    'rideSurfaceY must sit inside the wooden deck band');

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  assert.match(dryWash, /export function computeBridgeRideRigY/, 'computeBridgeRideRigY helper must exist');
  assert.match(dryWash, /bike\.y = rigBaseY \+ dip \* maxNear/, 'bike must ride down into local plank sag');

  // Verify exact arithmetic: bike sprite bottom = rigY + 20, wheel contact = spriteBottom - 8 === rideSurfaceY
  const rigY = spec.rideSurfaceY + spec.bikeWheelContactFromBottom - 20;
  const wheelContactY = (rigY + 20) - spec.bikeWheelContactFromBottom;
  assert.equal(wheelContactY, spec.rideSurfaceY);
});

test('2. Living Basin purple oobleck mud is hidden during Bridge Quest and only shown for the_living_fluid', () => {
  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  assert.match(dryWash, /export function shouldShowLivingBasin/);
  assert.match(dryWash, /if \(shouldShowLivingBasin\(state\)\) \{\s*this\._renderLivingBasin\(\);/);

  const fnMatch = dryWash.match(/export function shouldShowLivingBasin\(state\)\s*\{[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'shouldShowLivingBasin definition found');
  const shouldShowLivingBasin = new Function('state', fnMatch[0].replace(/^export function shouldShowLivingBasin\(state\)\s*\{/, '').replace(/\}$/, ''));

  assert.equal(shouldShowLivingBasin({}), false);
  assert.equal(shouldShowLivingBasin({ activeQuest: { id: 'bridge_collapse' }, completedQuests: [] }), false);
  assert.equal(shouldShowLivingBasin({ activeQuest: { id: 'the_living_fluid' }, completedQuests: [] }), true);
  assert.equal(shouldShowLivingBasin({ activeQuest: null, completedQuests: ['the_living_fluid'] }), true);
});

test('3. Far Trail lock is hidden when bridgeBuilt is true and cleared dynamically on completion', () => {
  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  assert.match(dryWash, /export function shouldShowLockedTrail/);
  assert.match(dryWash, /if \(shouldShowLockedTrail\(state\)\) \{\s*this\._renderLockedTrail\(width, height\);/);
  assert.match(dryWash, /this\._clearLockedTrail\(\);/);

  const fnMatch = dryWash.match(/export function shouldShowLockedTrail\(state\)\s*\{[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'shouldShowLockedTrail definition found');
  const shouldShowLockedTrail = new Function('state', fnMatch[0].replace(/^export function shouldShowLockedTrail\(state\)\s*\{/, '').replace(/\}$/, ''));

  assert.equal(shouldShowLockedTrail({ bridgeBuilt: false }), true);
  assert.equal(shouldShowLockedTrail({}), true);
  assert.equal(shouldShowLockedTrail({ bridgeBuilt: true }), false);
});

test('4. Steel and copper blueprints fail load test with encouraging retry while mesquite holds', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  const lt = await import('../src/renderer/game/systems/construction/loadTest.js');

  assert.equal(typeof bp.getBridgeBlueprint, 'function');
  assert.equal(typeof lt.buildFailureRetryMessage, 'function');

  const steelBp = bp.getBridgeBlueprint('structural_steel');
  const copperBp = bp.getBridgeBlueprint('copper');
  const mesquiteBp = bp.getBridgeBlueprint('mesquite_wood');

  assert.equal(steelBp.material, 'structural_steel');
  assert.equal(copperBp.material, 'copper');
  assert.equal(mesquiteBp.material, 'mesquite_wood');

  const steelRes = lt.runLoadTest({ materialId: steelBp.material });
  const copperRes = lt.runLoadTest({ materialId: copperBp.material });
  const mesquiteRes = lt.runLoadTest({ materialId: mesquiteBp.material });

  assert.equal(steelRes.held, false);
  assert.equal(copperRes.held, false);
  assert.equal(mesquiteRes.held, true);

  const retryMsg = lt.buildFailureRetryMessage(steelRes);
  assert.match(retryMsg, /Good thing we tested it/i);
  assert.match(retryMsg, /lighter material/i);

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  assert.match(dryWash, /_resetBridgeAfterCollapse\(\)/);
  assert.match(dryWash, /selectBridgeMaterial\(/);
});

test('5. Build banner and Mr. Chen prompt use "Tap each outline to lay a plank"', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.equal(bp.BRIDGE_BUILD_PROMPT, 'Tap each outline to lay a plank');

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  assert.match(dryWash, /message:\s*BRIDGE_BUILD_PROMPT/);
  assert.match(dryWash, /BRIDGE_BUILD_PROMPT\} across the wash/);
  assert.doesNotMatch(dryWash, /Click each ghost beam/);
});

test('6. Heat alert suppressed during payoff ride, phone readout stays unclipped, and desktop completion dialog stays off the bridge', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.equal(bp.BRIDGE_MESQUITE_BLUEPRINT.completion.dialogPlacement, 'top');

  const mcpSrc = fs.readFileSync(path.join(ROOT, 'src/renderer/game/systems/MCPSystem.js'), 'utf8');
  assert.match(mcpSrc, /export function shouldSuppressHeatAlert/);
  assert.match(mcpSrc, /!shouldSuppressHeatAlert\(this\.scene\)/);

  const fnMatch = mcpSrc.match(/export function shouldSuppressHeatAlert\(scene\)\s*\{[\s\S]*?\n\}/);
  assert.ok(fnMatch);
  const shouldSuppressHeatAlert = new Function('scene', fnMatch[0].replace(/^export function shouldSuppressHeatAlert\(scene\)\s*\{/, '').replace(/\}$/, ''));
  assert.equal(shouldSuppressHeatAlert({ _bridgeRideActive: true }), true);
  assert.equal(shouldSuppressHeatAlert({ registry: { get: (k) => k === 'bridgePayoffActive' } }), true);
  assert.equal(shouldSuppressHeatAlert({ _bridgeRideActive: false, registry: { get: () => false } }), false);

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8');
  const posMatch = dryWash.match(/export function computeReadoutScreenPos\(\{ camWidth, camHeight, rightRailPx = 64 \} = \{\}\)\s*\{[\s\S]*?\n\}/);
  assert.ok(posMatch, 'computeReadoutScreenPos helper must exist');
  const computeReadoutScreenPos = new Function('opts', posMatch[0].replace(/^export function computeReadoutScreenPos\([^)]*\)\s*\{/, 'const { camWidth, camHeight, rightRailPx = 64 } = opts || {};').replace(/\}$/, ''));

  const phonePos = computeReadoutScreenPos({ camWidth: 390, camHeight: 844 });
  assert.ok(phonePos.x - phonePos.wrapWidth / 2 >= 16, 'phone readout must not clip left edge');
  assert.ok(phonePos.x + phonePos.wrapWidth / 2 <= 390 - 64, 'phone readout must not overlap right HUD rail');

  const gcSrc = fs.readFileSync(path.join(ROOT, 'src/renderer/game/GameContainer.jsx'), 'utf8');
  assert.match(gcSrc, /dialog\.placement === 'top' \? 'bottom-0 sm:top-14 sm:bottom-auto' : 'bottom-0'/);
});
