/**
 * Wave 2 / Card #43: Mobile & tablet HUD/label overlap fixes + Act 1 polish.
 *
 * Covers:
 *  1. Phone 390x844 Garage onboarding hint pill clears the D-pad and "Go Outside".
 *  2. Phone 390x844 Street "Neighborhood" sign dodges the right HUD rail as one
 *     atomic container (board + text move together).
 *  3. Tablet 1024x768 & Phone 390x844 DesertEdge right playable bound keeps Zuzu
 *     clear of the right-hand HUD icon rail.
 *  4. Desktop 1280x720 StreetBlockScene label/prop clearance:
 *     - "Back to Garage" pill sits cleanly above the wooden arrow signpost.
 *     - "E Trailside" sign pole is clear of Mr. Chen's head/hat.
 *     - "Ramirez House" pill is clear of Mrs. Ramirez's hair.
 *     - No south-west tree sits under the bottom-left D-pad.
 *  5. StreetBlockScene has no raw text: step.text fallback left over from PR #24.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as safeZones from '../src/renderer/game/ui/safeZones.js';
import { dodgeHud } from '../src/renderer/game/systems/hudDodge.js';
import { WORLD_SIGN_DEPTH } from '../src/renderer/game/systems/labelLayout.js';

const root = new URL('../', import.meta.url);
const readText = (rel) => readFileSync(new URL(rel, root), 'utf8');

test('computeRightPlayableInset keeps Zuzu clear of the right HUD rail on tablet & phone', () => {
  const { computeRightPlayableInset, HUD_RAIL_PX } = safeZones;
  assert.equal(typeof computeRightPlayableInset, 'function', 'computeRightPlayableInset must be exported');

  // Desktop 1280x720: 1000px world at zoom 1.0286 -> right edge at ~1154px, well left of rail (~1216px)
  const desktopInset = computeRightPlayableInset({
    worldWidth: 1000,
    camWidth: 1280,
    camZoom: 720 / 700,
    rightRailLeft: 1216,
    margin: 6,
  });
  assert.equal(desktopInset, 0);

  // Tablet 1024x768: 1000px world fills viewport -> world right edge at 1024px, rail starts at 968px
  const tabletZoom = 1024 / 1000;
  const tabletInset = computeRightPlayableInset({
    worldWidth: 1000,
    camWidth: 1024,
    camZoom: tabletZoom,
    rightRailLeft: 968,
    margin: 6,
  });
  assert.ok(tabletInset > 0, 'tablet needs a positive right playable inset');
  const tabletBoundScreenX = (1000 - tabletInset) * tabletZoom;
  assert.ok(tabletBoundScreenX <= 968 - 6, 'expected tablet screen right <= 962');

  // Phone 390x844: camera overflows horizontally -> world right edge clamps to 390px, rail at 334px
  const phoneZoom = 844 / 700;
  const phoneInset = computeRightPlayableInset({
    worldWidth: 1000,
    camWidth: 390,
    camZoom: phoneZoom,
    rightRailLeft: 390 - HUD_RAIL_PX,
    margin: 6,
  });
  assert.ok(phoneInset > 0, 'phone needs a positive right playable inset');
  const phoneBoundScreenX = 390 - phoneInset * phoneZoom;
  assert.ok(phoneBoundScreenX <= 390 - HUD_RAIL_PX - 6, 'expected phone screen right <= 328');
});

test('dodgeHud nudges hudDodgeGroup sign containers atomically clear of the right rail on phone', () => {
  const { HUD_RAIL_PX } = safeZones;
  const childText = {
    type: 'Text',
    visible: true,
    x: 0,
    y: 0,
    displayWidth: 124,
    getBounds: () => ({ x: 438, y: 36, width: 124, height: 22 }),
  };
  const store = new Map([['hudDodgeGroup', true]]);
  const signContainer = {
    type: 'Container',
    visible: true,
    depth: WORLD_SIGN_DEPTH,
    x: 500,
    y: 68,
    width: 168,
    height: 38,
    scrollFactorX: 1,
    scrollFactorY: 1,
    list: [childText],
    getData: (k) => store.get(k),
    setData: (k, v) => { store.set(k, v); return signContainer; },
    getBounds: () => ({ x: signContainer.x - 84, y: signContainer.y - 19, width: 168, height: 38 }),
  };
  const scene = {
    cameras: {
      main: { width: 390, height: 844, zoom: 1, scrollX: 200, scrollY: 0 },
    },
    game: { canvas: null },
    children: { list: [signContainer] },
  };

  dodgeHud(scene);

  const screenRight = (signContainer.x + signContainer.width / 2) - scene.cameras.main.scrollX;
  assert.ok(screenRight <= 390 - HUD_RAIL_PX, 'expected sign right edge <= ' + (390 - HUD_RAIL_PX) + ', got ' + screenRight);
  assert.equal(childText.x, 0);
});

test('StreetBlockScene layout keeps E Trailside pole off Mr. Chen, Ramirez House off hair, and SW tree off D-pad', () => {
  const street = JSON.parse(readText('public/layouts/street-block.layout.json')).objects;

  assert.ok(
    Math.abs(street.street_sign.x - street.npc_mr_chen.x) >= 60,
    'expected street_sign.x (' + street.street_sign.x + ') >= 60px from npc_mr_chen.x (' + street.npc_mr_chen.x + ')',
  );

  const ramirezGap = street.npc_mrs_ramirez.y - street.ramirez_house_label.y;
  assert.ok(ramirezGap >= 85, 'expected npc_mrs_ramirez.y - ramirez_house_label.y >= 85, got ' + ramirezGap);

  const underDpad = street.trees.filter((t) => t.x < 140 && t.y > 580);
  assert.deepEqual(underDpad, [], 'no tree should sit under the bottom-left D-pad');
});

test('Garage onboarding hint pill uses phone-safe clearance above the D-pad', () => {
  const src = readText('src/renderer/game/GameContainer.jsx');
  assert.match(src, /data-hud-hint="garage-onboarding"/);
  assert.match(src, /bottom-48\s+sm:bottom-28/);
});

test('Back to Garage signpost draws a high-contrast pill cleanly above the wooden arrow', () => {
  const src = readText('src/game/art/placeholderFactories.js');
  const idx = src.indexOf('export function createGarageLeftSignPlaceholder');
  assert.ok(idx !== -1);
  const block = src.slice(idx, idx + 1200);
  assert.match(block, /fillRoundedRect\(-54,\s*-104,\s*108,\s*22/);
  assert.doesNotMatch(block, /add\.text\(0,\s*-26,\s*'Back to Garage'/);
});

test('StreetBlockScene has no raw text: step.text fallbacks remaining', () => {
  const src = readText('src/renderer/game/scenes/StreetBlockScene.js');
  assert.doesNotMatch(src, /text:\s*step\.text\b/);
  assert.match(src, /text:\s*resolveStepText\(step,\s*state\)/);
});
