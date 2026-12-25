/**
 * The part ratings on the Assemble buttons (audit of b1f7bcd5: a comment in the
 * middle of a line had swallowed them). Reads the drawn text, at three sizes,
 * and checks each rating sits inside its own button without covering the name.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';
import { dismissDialogs } from './helpers/overlapAudit.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'ebike-labels');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const SAVE = {
  version: 7,
  player: { x: 400, y: 350, scene: 'ZuzuGarageScene' },
  inventory: [],
  completedQuests: [],
  activeQuest: null,
  zuzubucks: 0,
  hasSeenOnboarding: true,
  materials: {},
  milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
};

const RATINGS = {
  opt_motor_m500: /V rated/,
  opt_pack_v36: /10S NMC/,
  opt_pack_built: /you built it/,
  opt_chemistry_lfp: /heat tolerant/,
  opt_controller_c36: /36 V · 15 A/,
  opt_controller_c52: /52 V · 30 A/,
  opt_wiring_awg16: /thin/,
  opt_wiring_awg10: /heavy/,
};

for (const vp of [
  { tag: 'desktop', width: 1280, height: 720 },
  { tag: 'tablet', width: 1024, height: 768 },
  { tag: 'phone', width: 390, height: 844 },
  { tag: 'small-phone', width: 360, height: 640 },
]) {
  test.describe(`${vp.tag} ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('every part button shows its rating, inside the button', async ({ page }) => {
      await page.addInitScript((s) => localStorage.setItem('bikebrowser_game_save', JSON.stringify(s)), SAVE);
      await waitForGameBoot(page);
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('ZuzuGarageScene')?.scene.isActive());
      await page.waitForTimeout(1200);
      await dismissDialogs(page);
      const at = JSON.parse(fs.readFileSync(path.join('public', 'layouts', 'ebike-garage.layout.json'), 'utf8')).objects.interact_ebike;
      await page.evaluate(({ x, y }) => window.__phaserGame.scene.getScene('ZuzuGarageScene').player.sprite.body.reset(x, y), at);
      await page.waitForTimeout(400);
      await dismissDialogs(page);
      await page.keyboard.press('e', { delay: 150 });
      await page.waitForFunction(() => window.__phaserGame.scene.getScene('EbikeBenchScene')?.scene.isActive());
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(SHOT_DIR, `${vp.tag}-assemble.png`) });

      const buttons = await page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('EbikeBenchScene');
        const texts = s._layer.list.filter((o) => o.type === 'Text').map((o) => {
          const b = o.getBounds();
          return { text: o.text, x: b.x, y: b.y, w: b.width, h: b.height };
        });
        return s._controls.filter((c) => c.id.startsWith('opt_')).map((c) => ({
          id: c.id, x: c.x, y: c.y, w: c.w, h: c.h,
          texts: texts.filter((t) => t.x + t.w / 2 > c.x && t.x + t.w / 2 < c.x + c.w && t.y + t.h / 2 > c.y && t.y + t.h / 2 < c.y + c.h),
        }));
      });
      for (const [id, rating] of Object.entries(RATINGS)) {
        const b = buttons.find((c) => c.id === id);
        expect(b.texts.map((t) => t.text.replace(/\n/g, ' ')).join(' | '), id).toMatch(rating);
      }
      const bad = [];
      for (const b of buttons) {
        for (const t of b.texts) {
          // one pixel of slack: text boxes include their own line leading
          if (t.x < b.x - 1 || t.x + t.w > b.x + b.w + 1 || t.y < b.y - 1 || t.y + t.h > b.y + b.h + 1) bad.push(`${b.id}: "${t.text}" leaves the button`);
        }
        const [name, sub] = [...b.texts].sort((p, q) => p.y - q.y);
        if (sub && name.y + name.h > sub.y + 2) bad.push(`${b.id}: "${name.text}" covers "${sub.text}"`);
      }
      expect(bad).toEqual([]);

      // Zoomed below 1x, nearest sampling drops pixel rows out of the digits (FilterMode.LINEAR is 0).
      const thinned = await page.evaluate(() => {
        const s = window.__phaserGame.scene.getScene('EbikeBenchScene');
        if (s.cameras.main.zoom >= 1) return [];
        return s._layer.list.filter((o) => o.type === 'Text' && o.texture.source[0].scaleMode !== 0).map((o) => o.text);
      });
      expect(thinned).toEqual([]);
    });
  });
}
