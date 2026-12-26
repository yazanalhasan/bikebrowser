/**
 * Safe in-game Back button navigation.
 *
 * Pure decision (arc.md §4, §8.1): no Phaser or React Router imports.
 * Ensures clicking the top-left Back (←) button never kicks the player out
 * of /play to a blank tab or external page when there is no browser history.
 */

const MAX_SCENE_HISTORY = 20;

const PARENT_SCENE = {
  DesertEdgeScene: { targetScene: 'StreetBlockScene', spawn: 'fromDesert' },
  MaterialLabScene: { targetScene: 'ZuzuGarageScene', spawn: 'default' },
  ThermalRigScene: { targetScene: 'ZuzuGarageScene', spawn: 'default' },
  BicycleDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromPracticeStand' },
  EbikeDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromEbikeStand' },
  CarDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromCarStand' },
  MotorcycleDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromMotorcycleStand' },
  DhowDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromDhowStand' },
  MotorboatDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromMotorboatStand' },
  AirplaneDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromAirplaneStand' },
  SpaceshipDemoScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromSpaceshipStand' },
  BioLabScene: { targetScene: 'ZuzuGarageScene', spawn: 'fromBioLab' },
  VehicleLabScene: { targetScene: 'ZuzuGarageScene', spawn: 'default' },
  BoatQuestScene: { targetScene: 'VehicleLabScene', spawn: 'default' },
  StreetBlockScene: { targetScene: 'ZuzuGarageScene', spawn: 'default' },
};

/**
 * Push a scene transition onto the in-game scene history stack.
 *
 * @param {string[]} history
 * @param {string|null|undefined} fromScene
 * @param {string|null|undefined} toScene
 * @returns {string[]}
 */
export function pushSceneHistory(history, fromScene, toScene) {
  const list = Array.isArray(history) ? [...history] : [];
  if (!fromScene || fromScene === toScene) return list;
  if (list[list.length - 1] !== fromScene) {
    list.push(fromScene);
  }
  return list.slice(-MAX_SCENE_HISTORY);
}

/**
 * Decide what the top-left Back (←) button should do.
 *
 * Priority:
 *  1. Close any open HUD modal/panel.
 *  2. Return to the previous scene in in-game sceneHistory.
 *  3. Return to the current scene's parent scene (or ZuzuGarageScene).
 *  4. If already at ZuzuGarageScene with no history, navigate to in-app '/' home.
 *
 * Never returns a raw browser history.back() action that could exit to about:blank.
 *
 * @param {object} args
 * @param {boolean} [args.hasOpenPanel=false]
 * @param {string|null} [args.activeScene=null]
 * @param {string[]} [args.sceneHistory=[]]
 * @returns {{type:'close_panel'}|{type:'scene',targetScene:string,spawn:string,remainingHistory:string[]}|{type:'route',to:string}}
 */
export function resolveInGameBackAction({
  hasOpenPanel = false,
  activeScene = null,
  sceneHistory = [],
} = {}) {
  if (hasOpenPanel) {
    return { type: 'close_panel' };
  }

  const stack = Array.isArray(sceneHistory) ? [...sceneHistory] : [];
  while (stack.length > 0 && stack[stack.length - 1] === activeScene) {
    stack.pop();
  }
  if (stack.length > 0) {
    const targetScene = stack.pop();
    return {
      type: 'scene',
      targetScene,
      spawn: 'default',
      remainingHistory: stack,
    };
  }

  if (activeScene && activeScene !== 'ZuzuGarageScene') {
    const parent = PARENT_SCENE[activeScene] || { targetScene: 'ZuzuGarageScene', spawn: 'default' };
    return {
      type: 'scene',
      targetScene: parent.targetScene,
      spawn: parent.spawn,
      remainingHistory: [],
    };
  }

  return { type: 'route', to: '/' };
}

