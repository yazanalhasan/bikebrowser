// The Thermal Lab's START TEST button must not sit on the test rig.
//
// Card #538: on the desktop bench the button (world y 388-432) covered the
// middle of the rig's base bar (y 381-399). Portrait and the sideways phone
// put the button somewhere else, so all three of the card's sizes are
// measured rather than only the two that failed.
import { expect, test } from '../quietTest.js';

import { bootToScene, shot } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390', width: 844, height: 390 },
];

for (const vp of SIZES) {
  test(`Thermal Rig: START TEST is clear of the rig at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'ThermalRigScene');
    await shot(page, 'ThermalRigScene', vp.name, 1, 'start-button-clear-of-rig');

    const { parts, hits } = await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === 'ThermalRigScene');
      const caption = scene.children.list.find((o) => o.type === 'Text' && o.text === 'Run the test');
      // The button, its label, and the caption under it where there is one.
      const button = [scene._startBtnBg, scene._startBtnLabel, caption].filter(Boolean);
      // Everything the rig is drawn from, the rod included.
      const rig = [...scene._apparatusLayer.list, ...scene._specimenLayer.list];
      const overlaps = [];
      for (const b of button) {
        const a = b.getBounds();
        for (const r of rig) {
          const c = r.getBounds();
          if (a.x < c.x + c.width && a.x + a.width > c.x
            && a.y < c.y + c.height && a.y + a.height > c.y) {
            overlaps.push(`${b.type} ${Math.round(a.y)}-${Math.round(a.y + a.height)} on `
              + `${r.type} at ${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.width)}x${Math.round(c.height)}`);
          }
        }
      }
      return { parts: rig.length, hits: overlaps };
    });

    // An empty rig would pass the intersection check for the wrong reason.
    expect(parts, 'rig parts measured').toBeGreaterThan(8);
    expect(hits).toEqual([]);
  });
}
