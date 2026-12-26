/**
 * Zone Label — canonical, player-readable on-screen zone name for every scene.
 *
 * Derives from `sceneRegistry.js` with clean overrides for map scenes so
 * every playable scene displays a consistent, non-overlapping HUD badge.
 */

import { SCENE_MAP } from '../systems/sceneRegistry.js';

const ZONE_OVERRIDES = {
  OverworldScene: 'Neighborhood Map',
  WorldMapScene: 'World Map',
  StreetBlockScene: 'Home Street',
  DesertEdgeScene: 'Desert Edge',
  DogParkScene: 'Dog Park',
  ZuzuGarageScene: "Zuzu's Garage",
  MaterialLabScene: 'Materials Test Lab',
  ThermalRigScene: 'Thermal Lab',
  BicycleDemoScene: 'Bike Practice Corner',
  EbikeDemoScene: 'Andes Workshop',
  CarDemoScene: 'Salt-flat Garage',
  MotorcycleDemoScene: 'Steppe Workshop',
  DhowDemoScene: 'Coastal Boatyard',
  MotorboatDemoScene: 'Reef-side Dock',
  AirplaneDemoScene: 'Highland Hangar',
  SpaceshipDemoScene: 'Launch-pad Bay',
  DryWashScene: 'Dry Wash',
  AltiplanoScene: 'Altiplano Cooperative',
  LakeEdgeScene: 'Lake Edge',
  DesertTrailScene: 'Desert Trail',
  DesertForagingScene: 'Sonoran Foraging Grounds',
  CopperMineScene: 'Abandoned Copper Mine',
  SaltRiverScene: 'Salt River Basin',
  MountainScene: 'Mountain Trail',
  SportsFieldsScene: 'Sports Fields',
  CommunityPoolScene: 'Community Pool',
};

/**
 * Return the clean on-screen zone label for a Phaser scene key, or null
 * for non-playable overlay scenes.
 * @param {string|null|undefined} sceneKey
 * @returns {string|null}
 */
export function getZoneLabel(sceneKey) {
  if (!sceneKey || typeof sceneKey !== 'string') return null;
  if (ZONE_OVERRIDES[sceneKey]) return ZONE_OVERRIDES[sceneKey];
  const def = SCENE_MAP[sceneKey];
  return def?.name || null;
}
