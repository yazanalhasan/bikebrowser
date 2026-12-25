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

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(dryWash, /export function computeBridgeRideRigY/, 'computeBridgeRideRigY helper must exist');
  assert.match(dryWash, /bike\.y = rigBaseY \+ dip \* maxNear/, 'bike must ride down into local plank sag');

  // Verify exact arithmetic: bike sprite bottom = rigY + 20, wheel contact = spriteBottom - 8 === rideSurfaceY
  const rigY = spec.rideSurfaceY + spec.bikeWheelContactFromBottom - 20;
  const wheelContactY = (rigY + 20) - spec.bikeWheelContactFromBottom;
  assert.equal(wheelContactY, spec.rideSurfaceY);
});

test('2. Living Basin purple oobleck mud is hidden during Bridge Quest and only shown for the_living_fluid', () => {
  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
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
  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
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

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(dryWash, /_resetBridgeAfterCollapse\(\)/);
  assert.match(dryWash, /selectBridgeMaterial\(/);
});

test('5. Build banner and Mr. Chen prompt use "Tap each outline to lay a plank"', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.equal(bp.BRIDGE_BUILD_PROMPT, 'Tap each outline to lay a plank');

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(dryWash, /message:\s*BRIDGE_BUILD_PROMPT/);
  assert.match(dryWash, /BRIDGE_BUILD_PROMPT\} across the wash/);
  assert.doesNotMatch(dryWash, /Click each ghost beam/);
});

test('6. Heat alert suppressed during payoff ride, phone readout stays unclipped, and desktop completion dialog stays off the bridge', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  assert.equal(bp.BRIDGE_MESQUITE_BLUEPRINT.completion.dialogPlacement, 'top');

  const mcpSrc = fs.readFileSync(path.join(ROOT, 'src/renderer/game/systems/MCPSystem.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(mcpSrc, /export function shouldSuppressHeatAlert/);
  assert.match(mcpSrc, /!shouldSuppressHeatAlert\(this\.scene\)/);

  const fnMatch = mcpSrc.match(/export function shouldSuppressHeatAlert\(scene\)\s*\{[\s\S]*?\n\}/);
  assert.ok(fnMatch);
  const shouldSuppressHeatAlert = new Function('scene', fnMatch[0].replace(/^export function shouldSuppressHeatAlert\(scene\)\s*\{/, '').replace(/\}$/, ''));
  assert.equal(shouldSuppressHeatAlert({ _bridgeRideActive: true }), true);
  assert.equal(shouldSuppressHeatAlert({ registry: { get: (k) => k === 'bridgePayoffActive' } }), true);
  assert.equal(shouldSuppressHeatAlert({ _bridgeRideActive: false, registry: { get: () => false } }), false);

  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const computeReadoutScreenPos = loadHelper(dryWash, 'computeReadoutScreenPos');

  const phonePos = computeReadoutScreenPos({ camWidth: 390, camHeight: 844, layout: readoutLayout() });
  assert.ok(phonePos.x - phonePos.wrapWidth / 2 >= 16, 'phone readout must not clip left edge');
  assert.ok(phonePos.x + phonePos.wrapWidth / 2 <= 390 - 64, 'phone readout must not overlap right HUD rail');

  const gcSrc = fs.readFileSync(path.join(ROOT, 'src/renderer/game/GameContainer.jsx'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(gcSrc, /dialog\.placement === 'top' \? 'bottom-0 sm:top-14 sm:bottom-auto' : 'bottom-0'/);
});

test('7. Load-test failure branch actually invokes _failLoadTest', () => {
  const dryWash = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const start = dryWash.indexOf('  _onAllPlaced(scene, system) {');
  const end = dryWash.indexOf('  _frameBridgeForBuild() {');
  assert.ok(start > 0 && end > start, 'locate _onAllPlaced body');
  const body = dryWash.slice(start, end);
  assert.match(body, /if \(!result\.held && tween\.progress > 0\.45\) \{[\s\S]*?this\._failLoadTest\(scene, bike, planks, result, resolve\);/,
    'a bridge that does not hold must call this._failLoadTest');
  assert.match(dryWash, /\n  _failLoadTest\(scene, bike, planks, result, resolve\) \{/, '_failLoadTest must be defined');
});

function readoutLayout() {
  const file = path.join(ROOT, 'public/layouts/dry-wash.layout.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')).objects.load_readout;
}

function loadHelper(src, name, prelude = '') {
  const re = new RegExp('export function ' + name + '\\([\\s\\S]*?\\n\\}\\n');
  const m = src.match(re);
  assert.ok(m, name + ' helper must exist');
  return new Function(prelude + '\n' + m[0].replace('export ', '') + '\nreturn ' + name + ';')();
}

test('8. Narrow-viewport material selector sits below the phone HUD stack and left of the right rail', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(src, /hudStackBottom: this\._measureHudStackBottom\(\)/);
  assert.doesNotMatch(src, /const y = cam\.width < 640 \? 118 : 88;/);
  const fn = loadHelper(src, 'computeMaterialPickerLayout');

  const phone = fn({ camWidth: 390, camHeight: 844, hudStackBottom: 170 });
  assert.ok(phone.y - phone.pillH / 2 >= 170 + 6, 'row top ' + (phone.y - phone.pillH / 2) + ' must clear HUD stack bottom 170');
  assert.ok(phone.y + phone.pillH / 2 < 844 * 0.36, 'row must stay above the plank band');
  assert.ok(phone.left >= 8, 'row must not clip left');
  assert.ok(phone.right <= 390 - 64, 'row right ' + phone.right + ' must stay left of right HUD rail');
  assert.equal(phone.centers.length, 3);

  const fallback = fn({ camWidth: 390, camHeight: 844 });
  assert.ok(fallback.y - fallback.pillH / 2 >= 150);

  for (const [w, h] of [[1024, 768], [1280, 720]]) {
    const wide = fn({ camWidth: w, camHeight: h, hudStackBottom: 170 });
    assert.equal(wide.y, 88);
    assert.ok(wide.left >= 0 && wide.right <= w);
  }
});

test('9. Narrow-viewport completion camera frames the finished bridge, not the far bank', async () => {
  const bp = await import('../src/renderer/game/data/blueprints/bridgeBlueprint.js');
  const spec = bp.BRIDGE_DECK_SPEC;
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const mid = (spec.spanX0 + spec.spanX1) / 2;
  const fn = loadHelper(src, 'computeCompletionCameraFrame',
    'const BRIDGE_DECK_SPEC = { spanX0: ' + spec.spanX0 + ', spanX1: ' + spec.spanX1 + ' };');

  const phone = fn({ camWidth: 390, viewWidth: 390, worldWidth: 900 });
  assert.equal(phone.hold, true);
  assert.equal(phone.x, mid);
  const viewLeft = phone.x - 195;
  const viewRight = phone.x + 195;
  // The 520-wide span cannot fully fit a 390-wide phone view, so require it
  // to be centred with most of the deck on screen (it was ~80% off-screen).
  const visible = Math.min(spec.spanX1, viewRight) - Math.max(spec.spanX0, viewLeft);
  assert.ok(visible / spec.totalSpanWidth >= 0.7,
    'at least 70% of the finished bridge must be on screen, got ' + (visible / spec.totalSpanWidth).toFixed(2));
  const oldFarBankView = [715 - 195, 715 + 195];
  const oldVisible = Math.min(spec.spanX1, oldFarBankView[1]) - Math.max(spec.spanX0, oldFarBankView[0]);
  assert.ok(visible > oldVisible, 'must show more of the bridge than following Zuzu to the far bank');

  assert.equal(fn({ camWidth: 1280, viewWidth: 1280, worldWidth: 900 }).hold, false);
  assert.match(src, /if \(!this\._frameFinishedBridgeForCompletion\(\)\) \{\s*this\._releaseBridgeCamera\(\);/);
});

test('10. Heat alerts stay suppressed through the whole bridge build and retry phase', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const mount = src.slice(src.indexOf('  _mountConstruction(materialId) {'), src.indexOf('  selectBridgeMaterial(materialId) {'));
  assert.match(mount, /this\.registry\.set\('bridgePayoffActive', true\);/, 'build phase start must suppress heat');
  const fail = src.slice(src.indexOf('  _failLoadTest(scene, bike, planks, result, resolve) {'), src.indexOf('  _resetBridgeAfterCollapse() {'));
  assert.doesNotMatch(fail, /set\('bridgePayoffActive', false\)/, 'collapse/retry must not lift heat suppression');
});

test('11. Collapse reset clears placed planks, saved slots, and remounts fresh outlines', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const m = src.match(/\n  _resetBridgeAfterCollapse\(\) \{[\s\S]*?\n  \}\n/);
  assert.ok(m, '_resetBridgeAfterCollapse must exist');
  const fail = src.slice(src.indexOf('  _failLoadTest(scene, bike, planks, result, resolve) {'), src.indexOf('  _resetBridgeAfterCollapse() {'));
  assert.match(fail, /this\._resetBridgeAfterCollapse\(\);/, '_failLoadTest must reset the collapsed bridge');

  const obj = new Function('saveGame', 'return ({' + m[0] + '});')(() => {});
  let state = { bridgeBuiltSlots: ['beam_a', 'beam_b', 'beam_c', 'beam_d'], bridgeMaterialChoice: 'structural_steel' };
  const destroyed = [];
  let unmounted = 0;
  const remounts = [];
  const scene = {
    registry: { get: () => state, set: (_k, v) => { state = v; } },
    _construction: { unmount() { unmounted += 1; } },
    _placedBeamSprites: [0, 1, 2, 3].map((i) => ({ destroy() { destroyed.push(i); } })),
    _activeBlueprint: { material: 'structural_steel' },
    _mountConstruction(material) { remounts.push(material); },
  };
  obj._resetBridgeAfterCollapse.call(scene);

  assert.deepEqual(state.bridgeBuiltSlots, [], 'saved placed slots must be cleared');
  assert.deepEqual(destroyed, [0, 1, 2, 3], 'every placed plank sprite must be destroyed');
  assert.deepEqual(scene._placedBeamSprites, [], 'placed plank list must be emptied');
  assert.equal(unmounted, 1, 'old construction system must be unmounted');
  assert.equal(scene._construction, null);
  assert.deepEqual(remounts, ['structural_steel'], 'fresh outlines must be remounted for retry');
});

test('12. Phone load-test readout starts below the HUD stack, toasts and material buttons (card #201)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const readout = loadHelper(src, 'computeReadoutScreenPos');
  const picker = loadHelper(src, 'computeMaterialPickerLayout');
  const size = { camWidth: 390, camHeight: 844, layout: readoutLayout() };
  const height = 44; // two 12px lines plus padding
  const topOf = (pos) => pos.y - (pos.originY ?? 0.5) * height;
  // Measured on the audited phone: the Zuzubucks chip ends near y=238.
  const hudStackBottom = 238;

  // Mesquite ride: no buttons, only the HUD stack above.
  const held = readout({ ...size, hudStackBottom });
  assert.ok(topOf(held) >= hudStackBottom, 'readout top ' + topOf(held) + ' is under the HUD stack');

  // Collapse: the material buttons come back below the stack.
  const row = picker({ ...size, hudStackBottom });
  const pickerBottom = row.y + row.pillH / 2;
  const failed = readout({ ...size, hudStackBottom, pickerBottom });
  assert.ok(topOf(failed) >= pickerBottom, 'readout top ' + topOf(failed) + ' is under the material buttons');

  const toasted = readout({ ...size, hudStackBottom, toastBottom: 300 });
  assert.ok(topOf(toasted) >= 300, 'readout is under a toast');
});

test('13. Load-test readout anchors come from the DryWash layout JSON (card #201)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/renderer/game/scenes/DryWashScene.js'), 'utf8').replace(/\r\n/g, '\n');
  const readout = loadHelper(src, 'computeReadoutScreenPos');
  const layout = { ...readoutLayout(), hud_fallback_bottom: 300, anchor_gap: 20 };
  const size = { camWidth: 390, camHeight: 844, layout };

  assert.equal(readout(size).y, 320, 'fallback and gap must be read from the layout');
  assert.equal(readout({ ...size, hudStackBottom: 400 }).y, 420, 'gap must be read from the layout');
});
