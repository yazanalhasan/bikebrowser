// P4: the HUD icon hookup. What ships must not change: the switch is
// off by default. The owner approved the painted 32x32 icon look for
// all 97 slots (Card #44, 2026-12-23), so HUD_ICON_ART now maps every
// slot; the painted icons only draw when the switch is on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import ITEMS from '../src/renderer/game/data/items.js';
import SHOP_ITEMS from '../src/renderer/game/data/shop.js';
import {
  HUD_ICONS_KEY, HUD_ICON_ART, HUD_ICON_PX, HUD_SLOTS, allHudSlots, hudIconsEnabled, itemSlot,
  pendingHudIcons, resolveHudIcon, shopSlot,
} from '../src/renderer/game/ui/hudIcons.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function withPage({ search = '', stored = null }, fn) {
  const had = {
    location: Object.getOwnPropertyDescriptor(globalThis, 'location'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
  };
  Object.defineProperty(globalThis, 'location', { value: { search }, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k) => (k === HUD_ICONS_KEY ? stored : null) }, configurable: true,
  });
  try { return fn(); } finally {
    for (const [k, d] of Object.entries(had)) {
      if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
    }
  }
}

test('the switch is off by default, and on only by ?hudicons or the saved setting', () => {
  assert.equal(hudIconsEnabled(), false);
  assert.equal(withPage({}, hudIconsEnabled), false);
  assert.equal(withPage({ search: '?hudicons' }, hudIconsEnabled), true);
  assert.equal(withPage({ stored: '1' }, hudIconsEnabled), true);
  assert.equal(withPage({ stored: '0' }, hudIconsEnabled), false);
});

test('the owner-approved icon art covers every slot: all 100 are mapped', () => {
  const slots = Object.keys(allHudSlots()).sort();
  assert.equal(slots.length, 100);
  assert.deepEqual(Object.keys(HUD_ICON_ART).sort(), slots);
});

test('any art that is added later is a real file, in the art manifest, on a known slot', () => {
  const slots = allHudSlots();
  const manifest = JSON.parse(read('docs/act1-art-manifest.json'));
  const paths = new Set(manifest.entries.map((e) => e.target_repo_path));
  for (const [slot, url] of Object.entries(HUD_ICON_ART)) {
    assert.ok(slot in slots, `${slot} is not a slot`);
    const file = `public${url}`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${file} is missing`);
    assert.ok(paths.has(file), `${file} is not in docs/act1-art-manifest.json`);
  }
});

test('with the switch off, or no art, a slot renders the emoji that was there', () => {
  assert.deepEqual(resolveHudIcon('hud:inventory', '🎒', { enabled: false }), { glyph: '🎒' });
  // Switch on: the approved painted icon for the slot is drawn.
  assert.deepEqual(resolveHudIcon('hud:inventory', '🎒', { enabled: true }),
    { src: HUD_ICON_ART['hud:inventory'] });
  // Switch on but the slot has no art: the emoji that was there.
  assert.deepEqual(resolveHudIcon('hud:inventory', '🎒', { enabled: true, art: {} }), { glyph: '🎒' });
  const art = { 'hud:inventory': '/x.png' };
  assert.deepEqual(resolveHudIcon('hud:inventory', '🎒', { enabled: false, art }), { glyph: '🎒' });
  assert.deepEqual(resolveHudIcon('hud:inventory', '🎒', { enabled: true, art }), { src: '/x.png' });
  // An unknown item keeps the box it has today.
  assert.deepEqual(resolveHudIcon('item:not_a_thing', undefined, { enabled: true }), { glyph: '📦' });
});

test('every item, shop row and HUD mark has a slot, and none is pending', () => {
  const slots = allHudSlots();
  for (const [id, item] of Object.entries(ITEMS)) assert.equal(slots[itemSlot(id)], item.icon);
  for (const row of SHOP_ITEMS) assert.equal(slots[shopSlot(row.id)], row.icon);
  const expected = Object.keys(HUD_SLOTS).length + Object.keys(ITEMS).length + SHOP_ITEMS.length;
  assert.equal(Object.keys(slots).length, expected);
  assert.equal(expected, 100);
  assert.equal(pendingHudIcons().length, 0);
  // With no art at all every slot is pending; one mapped slot leaves one fewer.
  assert.equal(pendingHudIcons({}).length, expected);
  assert.equal(pendingHudIcons({ 'hud:home': '/x.png' }).length, expected - 1);
  assert.equal(HUD_ICON_PX, 32);
});

test('the HUD draws its buttons, toasts, inventory, bench and shop through the hookup', () => {
  const hud = read('src/renderer/game/GameContainer.jsx');
  for (const slot of Object.keys(HUD_SLOTS)) {
    if (slot === 'hud:item_fallback') continue;
    assert.ok(hud.includes(`slot="${slot}"`), `${slot} is not wired`);
  }
  assert.ok((hud.match(/slot=\{itemSlot\(/g) || []).length >= 4);
  assert.match(hud, /slot=\{shopSlot\(item\.id\)\}/);
  const icon = read('src/renderer/game/components/HudIcon.jsx');
  assert.match(icon, /if \(!icon\.src\) return icon\.glyph;/);
  assert.match(icon, /imageRendering: 'pixelated'/);
  // The test-only art override is never read by a shipped build.
  assert.match(icon, /const TEST_ART = import\.meta\.env\.DEV \|\| import\.meta\.env\.VITE_E2E_HANDLE === 'true';/);
  assert.match(icon, /TEST_ART && typeof window !== 'undefined' \? window\.__bbHudIconArt : null/);
});

test('the pending list in the docs is the pending list in the code', () => {
  const doc = read('docs/hud-icon-slots.md');
  for (const { slot } of pendingHudIcons()) {
    assert.ok(doc.includes(`\`${slot}\``), `${slot} is missing from docs/hud-icon-slots.md`);
  }
});
