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
 *   2. the slot has art in HUD_ICON_ART. The owner approved the
 *      painted 32x32 look for all 100 slots (Card #44, 2026-12-23).
 *      The switch stays off by default. An entry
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
 * All 100 slots carry the owner-approved painted icons (Card #44).
 */
export const HUD_ICON_ART = Object.freeze({
  'hud:assistant': '/assets/game/ui/icons/hud_assistant.png',
  'hud:crafting': '/assets/game/ui/icons/hud_crafting.png',
  'hud:home': '/assets/game/ui/icons/hud_home.png',
  'hud:inventory': '/assets/game/ui/icons/hud_inventory.png',
  'hud:item_fallback': '/assets/game/ui/icons/hud_item_fallback.png',
  'hud:milestones': '/assets/game/ui/icons/hud_milestones.png',
  'hud:notebook': '/assets/game/ui/icons/hud_notebook.png',
  'hud:pause': '/assets/game/ui/icons/hud_pause.png',
  'hud:quests': '/assets/game/ui/icons/hud_quests.png',
  'hud:resume': '/assets/game/ui/icons/hud_resume.png',
  'hud:shop': '/assets/game/ui/icons/hud_shop.png',
  'hud:sound_off': '/assets/game/ui/icons/hud_sound_off.png',
  'hud:sound_on': '/assets/game/ui/icons/hud_sound_on.png',
  'item:agave_fiber': '/assets/game/ui/icons/item_agave_fiber.png',
  'item:algae_sample': '/assets/game/ui/icons/item_algae_sample.png',
  'item:aluminum': '/assets/game/ui/icons/item_aluminum.png',
  'item:barrel_cactus_pulp': '/assets/game/ui/icons/item_barrel_cactus_pulp.png',
  'item:basic_pump': '/assets/game/ui/icons/item_basic_pump.png',
  'item:basic_sensor': '/assets/game/ui/icons/item_basic_sensor.png',
  'item:battery_pack_kit': '/assets/game/ui/icons/item_battery_pack_kit.png',
  'item:bio_sample_agave': '/assets/game/ui/icons/item_bio_sample_agave.png',
  'item:bio_sample_bacteria': '/assets/game/ui/icons/item_bio_sample_bacteria.png',
  'item:bms_module': '/assets/game/ui/icons/item_bms_module.png',
  'item:brackets': '/assets/game/ui/icons/item_brackets.png',
  'item:brake_assembly': '/assets/game/ui/icons/item_brake_assembly.png',
  'item:brake_pads': '/assets/game/ui/icons/item_brake_pads.png',
  'item:cactus_water': '/assets/game/ui/icons/item_cactus_water.png',
  'item:calming_tea': '/assets/game/ui/icons/item_calming_tea.png',
  'item:casing_material': '/assets/game/ui/icons/item_casing_material.png',
  'item:cell_holder': '/assets/game/ui/icons/item_cell_holder.png',
  'item:chain_lube': '/assets/game/ui/icons/item_chain_lube.png',
  'item:circuit_boards': '/assets/game/ui/icons/item_circuit_boards.png',
  'item:components': '/assets/game/ui/icons/item_components.png',
  'item:copper_ore_sample': '/assets/game/ui/icons/item_copper_ore_sample.png',
  'item:copper_wire': '/assets/game/ui/icons/item_copper_wire.png',
  'item:creosote_leaves': '/assets/game/ui/icons/item_creosote_leaves.png',
  'item:creosote_resin': '/assets/game/ui/icons/item_creosote_resin.png',
  'item:deep_copper': '/assets/game/ui/icons/item_deep_copper.png',
  'item:desert_lavender_flowers': '/assets/game/ui/icons/item_desert_lavender_flowers.png',
  'item:display_unit': '/assets/game/ui/icons/item_display_unit.png',
  'item:drill': '/assets/game/ui/icons/item_drill.png',
  'item:drivetrain_assembly': '/assets/game/ui/icons/item_drivetrain_assembly.png',
  'item:ebike_conversion_kit': '/assets/game/ui/icons/item_ebike_conversion_kit.png',
  'item:energy_cake': '/assets/game/ui/icons/item_energy_cake.png',
  'item:ephedra_stems': '/assets/game/ui/icons/item_ephedra_stems.png',
  'item:fiber': '/assets/game/ui/icons/item_fiber.png',
  'item:frame_components': '/assets/game/ui/icons/item_frame_components.png',
  'item:healing_salve': '/assets/game/ui/icons/item_healing_salve.png',
  'item:hydration_jelly': '/assets/game/ui/icons/item_hydration_jelly.png',
  'item:inner_tube': '/assets/game/ui/icons/item_inner_tube.png',
  'item:inner_tube_material': '/assets/game/ui/icons/item_inner_tube_material.png',
  'item:jojoba_extract': '/assets/game/ui/icons/item_jojoba_extract.png',
  'item:jojoba_seeds': '/assets/game/ui/icons/item_jojoba_seeds.png',
  'item:lithium_cell': '/assets/game/ui/icons/item_lithium_cell.png',
  'item:mesquite_pods': '/assets/game/ui/icons/item_mesquite_pods.png',
  'item:mesquite_wood_sample': '/assets/game/ui/icons/item_mesquite_wood_sample.png',
  'item:microbial_sample': '/assets/game/ui/icons/item_microbial_sample.png',
  'item:motor_controller_kit': '/assets/game/ui/icons/item_motor_controller_kit.png',
  'item:multi_tool': '/assets/game/ui/icons/item_multi_tool.png',
  'item:nickel_strip': '/assets/game/ui/icons/item_nickel_strip.png',
  'item:palo_verde_pods': '/assets/game/ui/icons/item_palo_verde_pods.png',
  'item:patch_kit': '/assets/game/ui/icons/item_patch_kit.png',
  'item:pickaxe': '/assets/game/ui/icons/item_pickaxe.png',
  'item:plant_composite': '/assets/game/ui/icons/item_plant_composite.png',
  'item:prickly_pear_fruit': '/assets/game/ui/icons/item_prickly_pear_fruit.png',
  'item:prickly_pear_pads': '/assets/game/ui/icons/item_prickly_pear_pads.png',
  'item:protective_coating': '/assets/game/ui/icons/item_protective_coating.png',
  'item:raw_rubber': '/assets/game/ui/icons/item_raw_rubber.png',
  'item:reed_fiber': '/assets/game/ui/icons/item_reed_fiber.png',
  'item:river_minerals': '/assets/game/ui/icons/item_river_minerals.png',
  'item:saguaro_fruit': '/assets/game/ui/icons/item_saguaro_fruit.png',
  'item:scrap_metal': '/assets/game/ui/icons/item_scrap_metal.png',
  'item:scrap_rubber': '/assets/game/ui/icons/item_scrap_rubber.png',
  'item:steel_sample': '/assets/game/ui/icons/item_steel_sample.png',
  'item:steel_tubing': '/assets/game/ui/icons/item_steel_tubing.png',
  'item:stimulant_tea': '/assets/game/ui/icons/item_stimulant_tea.png',
  'item:sun_balm': '/assets/game/ui/icons/item_sun_balm.png',
  'item:surface_copper': '/assets/game/ui/icons/item_surface_copper.png',
  'item:tested_cell': '/assets/game/ui/icons/item_tested_cell.png',
  'item:tire_lever': '/assets/game/ui/icons/item_tire_lever.png',
  'item:tire_material': '/assets/game/ui/icons/item_tire_material.png',
  'item:tool_rack': '/assets/game/ui/icons/item_tool_rack.png',
  'item:wheel_assembly': '/assets/game/ui/icons/item_wheel_assembly.png',
  'item:wire_spool': '/assets/game/ui/icons/item_wire_spool.png',
  'item:wiring_harness': '/assets/game/ui/icons/item_wiring_harness.png',
  'item:wound_poultice': '/assets/game/ui/icons/item_wound_poultice.png',
  'item:brine_sample_andes': '/assets/game/ui/icons/item_brine_sample_andes.png',
  'item:quinoa_grain': '/assets/game/ui/icons/item_quinoa_grain.png',
  'item:silver_ore_andes': '/assets/game/ui/icons/item_silver_ore_andes.png',
  'item:wrench': '/assets/game/ui/icons/item_wrench.png',
  'item:yerba_mansa_root': '/assets/game/ui/icons/item_yerba_mansa_root.png',
  'item:yucca_fiber': '/assets/game/ui/icons/item_yucca_fiber.png',
  'item:yucca_root': '/assets/game/ui/icons/item_yucca_root.png',
  'shop:extra_patch_kit': '/assets/game/ui/icons/shop_extra_patch_kit.png',
  'shop:repair_stand': '/assets/game/ui/icons/shop_repair_stand.png',
  'shop:tool_rack': '/assets/game/ui/icons/shop_tool_rack.png',
  'shop:work_light': '/assets/game/ui/icons/shop_work_light.png',
  'toast:critical': '/assets/game/ui/icons/toast_critical.png',
  'toast:info': '/assets/game/ui/icons/toast_info.png',
  'toast:warning': '/assets/game/ui/icons/toast_warning.png',
});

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
