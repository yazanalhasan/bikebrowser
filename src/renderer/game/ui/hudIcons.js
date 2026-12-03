/**
 * hudIcons.js: painted icons for the HUD and the inventory (P4 hookup).
 *
 * The HUD is React (GameContainer.jsx) and its icons are emoji: the
 * button column, the toast marks and the 77 `icon` fields in
 * data/items.js. This file is the place a painted icon is plugged in,
 * one slot at a time, without touching the markup again.
 *
 * NOTHING HERE CHANGES WHAT SHIPS. Two things must both be true before
 * a child sees a painted icon instead of an emoji:
 *
 *   1. the switch is on: `?hudicons` in the address, or
 *      localStorage `bikebrowser_hud_icons` = "1";
 *   2. the slot has art in HUD_ICON_ART, which is EMPTY. No icon art
 *      goes in there until the owner has approved the look. An entry
 *      must be a file that exists and is in docs/act1-art-manifest.json
 *      (tests/hud-icons.test.mjs holds that).
 *
 * With either one missing, <HudIcon> renders the same emoji text node
 * as before, byte for byte.
 *
 * Slot names:
 *   hud:<name>     a HUD button or mark (HUD_SLOTS below)
 *   toast:<kind>   the mark at the start of a toast
 *   item:<id>      an item in data/items.js
 *   shop:<id>      a row in the garage shop (data/shop.js)
 */

import ITEMS from '../data/items.js';
import SHOP_ITEMS from '../data/shop.js';

/** localStorage key for the switch. */
export const HUD_ICONS_KEY = 'bikebrowser_hud_icons';

/** Painted size in CSS pixels: 32, or a 16 px icon drawn at 2x. */
export const HUD_ICON_PX = 32;

/** Every HUD slot and the emoji it stands in for today. */
export const HUD_SLOTS = Object.freeze({
  'hud:home': '🏠',
  'hud:quests': '📋',
  'hud:shop': '🏪',
  'hud:inventory': '🎒',
  'hud:notebook': '📓',
  'hud:crafting': '⚗️',
  'hud:milestones': '🏆',
  'hud:sound_on': '🔊',
  'hud:sound_off': '🔇',
  'hud:assistant': '🧠',
  'hud:pause': '⏸️',
  'hud:resume': '▶️',
  'hud:item_fallback': '📦',
  'toast:critical': '🚨',
  'toast:warning': '⚠️',
  'toast:info': '💡',
});

/**
 * Slot -> public URL of an approved painted icon.
 * EMPTY ON PURPOSE (see the top of this file).
 */
export const HUD_ICON_ART = Object.freeze({});

/** The slot for an item id. */
export function itemSlot(id) {
  return `item:${id}`;
}

/** The slot for a shop row. */
export function shopSlot(id) {
  return `shop:${id}`;
}

/** Every slot there is, with the emoji it replaces. */
export function allHudSlots() {
  const out = { ...HUD_SLOTS };
  for (const [id, item] of Object.entries(ITEMS)) out[itemSlot(id)] = item.icon;
  for (const row of SHOP_ITEMS) out[shopSlot(row.id)] = row.icon;
  return out;
}

/** Slots that still have no approved art: the list of icons to paint. */
export function pendingHudIcons(art = HUD_ICON_ART) {
  return Object.entries(allHudSlots())
    .filter(([slot]) => !art[slot])
    .map(([slot, glyph]) => ({ slot, glyph }));
}

/** Is the switch on? Off by default, and off wherever there is no page. */
export function hudIconsEnabled() {
  try {
    const search = globalThis.location?.search;
    if (search && new URLSearchParams(search).has('hudicons')) return true;
    return globalThis.localStorage?.getItem(HUD_ICONS_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * What to draw for a slot. `{ src }` for a painted icon, `{ glyph }`
 * for the emoji that is there today.
 *
 * `extraArt` is for a test build only (see HudIcon.jsx): it lets a
 * check put a known picture in a slot to prove the hookup draws it.
 */
export function resolveHudIcon(slot, glyph, { enabled = hudIconsEnabled(), art = HUD_ICON_ART, extraArt = null } = {}) {
  if (enabled && slot) {
    const src = art[slot] || extraArt?.[slot];
    if (typeof src === 'string' && src) return { src };
  }
  return { glyph: glyph ?? HUD_SLOTS[slot] ?? HUD_SLOTS['hud:item_fallback'] };
}
