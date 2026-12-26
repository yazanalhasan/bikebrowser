/**
 * The battery station in Zuzu's garage: the prop, its collision body, its
 * label and the interaction that opens the BatteryPackScene workshop.
 * Positions come from public/layouts/ebike-garage.layout.json.
 */

import { groundDepth } from '../../../game/assets/act1Art.js';
import { batteryArtKey } from '../data/batteryArt.js';
import { startBatteryWorkshop } from './BatteryPackScene.js';
import { WORLD_SIGN_DEPTH } from '../systems/labelLayout.js';

const WOOD = 0x8b5e34;
const WOOD_DARK = 0x5a3b22;
const EDGE = 0x2a1a14;

export function mountBatteryStation(scene, layout) {
  const { battery_station: st, battery_collision: coll, battery_label: label, interact_battery: hot } = layout;
  const baseY = st.y + st.h / 2;
  const tex = batteryArtKey('bat_station', scene);
  if (tex) {
    scene.addProp(tex, st.x, baseY, { displayWidth: st.w, depth: groundDepth(baseY) });
  } else {
    const g = scene.add.graphics();
    g.fillStyle(EDGE, 1);
    g.fillRect(st.x - st.w / 2, st.y - 6, st.w, st.h - 6);
    g.fillStyle(WOOD, 1);
    g.fillRect(st.x - st.w / 2 + 2, st.y - 4, st.w - 4, st.h - 10);
    g.fillStyle(WOOD_DARK, 1);
    g.fillRect(st.x - st.w / 2 + 2, st.y + st.h / 2 - 14, st.w - 4, 6);
    g.setDepth(groundDepth(baseY));
  }
  scene.addWall(coll.x, coll.y, coll.w, coll.h);
  const sign = scene.add.text(label.x, label.y, 'Battery station', {
    fontSize: '16px', fontFamily: 'sans-serif', color: '#7c2d12', fontStyle: 'bold',
    stroke: '#ffedd5', strokeThickness: 2,
  }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);
  scene.addInteractable({
    x: hot.x, y: hot.y, label: 'Battery station', icon: null, showNameLabel: false, radius: 70,
    onInteract: () => { startBatteryWorkshop(scene); },
  });
  return { sign };
}
