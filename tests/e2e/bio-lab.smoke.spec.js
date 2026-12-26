// Jamilla's biology lab: stage 0 by mouse, keyboard and touch, and the way
// in from the garage. No quest state is set up.
import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

const SHOTS = process.env.BB_SHOTS || 'test-results/bio-lab';

const scene = (page, fn, arg) => page.evaluate(([src, a]) => {
  const s = window.__phaserGame.scene.getScene('BioLabScene');
  // eslint-disable-next-line no-new-func
  return new Function('s', 'a', `return (${src})(s, a)`)(s, a);
}, [fn.toString(), arg]);

const active = (page, key) => page.waitForFunction(
  (k) => window.__phaserGame.scene.isActive(k), key,
);

async function openLab(page) {
  await waitForGameBoot(page);
  // The garage writes its welcome a moment after boot; let it, then close it.
  await page.waitForFunction(() => window.__phaserGame.registry.get('dialogEvent'));
  await page.evaluate(() => {
    const game = window.__phaserGame;
    game.registry.set('dialogEvent', null);
    game.scene.getScenes(true)[0].scene.start('BioLabScene');
  });
  await active(page, 'BioLabScene');
  await page.waitForTimeout(700);
}

/** Page coordinates of a point inside a layout entry. fx: 0 left, 1 right. */
const at = (page, name, fx = 0.5, fy = 0.5) => scene(page, (s, a) => {
  const o = s.layout[a.name];
  const cam = s.cameras.main;
  const view = cam.worldView;
  const rect = s.game.canvas.getBoundingClientRect();
  return {
    x: rect.x + (o.x + (a.fx - 0.5) * o.w - view.x) * cam.zoom,
    y: rect.y + (o.y + (a.fy - 0.5) * o.h - view.y) * cam.zoom,
  };
}, { name, fx, fy });

const bench = (page) => scene(page, (s) => s._bench && { ...s._bench, open: s._module.id });

const VIEWPORTS = [
  ['desktop', { width: 1280, height: 720 }, false],
  ['tablet', { width: 1024, height: 768 }, false],
  ['phone', { width: 390, height: 844 }, true],
  ['phone-sideways', { width: 844, height: 390 }, true],
];

/** Click, or tap on a touch screen. */
const presser = (page, touch) => async (p) => {
  if (touch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(150);
};

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(name, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`stage 0 predict, test, name (${name})`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await openLab(page);
      const press = presser(page, touch);
      await page.screenshot({ path: `${SHOTS}/${name}-1-menu.png` });

      await press(await at(page, 'station_1'));
      expect(await bench(page)).toBeFalsy(); // locked stays on the menu

      await press(await at(page, 'station_0'));
      expect((await bench(page)).step).toBe('predict');
      await page.screenshot({ path: `${SHOTS}/${name}-2-predict.png` });

      await press(await at(page, 'bench_choice_1'));
      expect((await bench(page)).step).toBe('test');

      // Slider track runs from 24px inside each end of the row.
      const row = await scene(page, (s) => s.layout.bench_slider_0);
      const fx = (v) => (24 + ((row.w - 48) * v) / 100) / row.w;
      const fy = (row.h / 2 + 12) / row.h;
      await press(await at(page, 'bench_slider_0', fx(55), fy));
      expect((await bench(page)).sawBest).toBe(true);
      await page.screenshot({ path: `${SHOTS}/${name}-3-healthy.png` });

      await press(await at(page, 'bench_slider_0', 0.99, fy));
      expect((await bench(page)).step).toBe('name');
      await page.screenshot({ path: `${SHOTS}/${name}-4-named.png` });

      await press(await at(page, 'benches_button'));
      expect(await bench(page)).toBeFalsy();
      expect(errors).toEqual([]);
    });
  });
}

// Benches behind a region quest: finish the quest in memory, then walk the
// bench. `end` is where the one test slider stops (0-100).
const QUEST_BENCHES = [
  { stage: 1, quest: 'andes_biology', answer: 2, slider: 1, end: 0.5 },
  { stage: 3, quest: 'zagros_biology', answer: 1, slider: 0, end: 1 },
  { stage: 2, quest: 'anatolia_biology', answer: 0, slider: 0, end: 1 },
  { stage: 4, quest: 'arabia_biology', answer: 1, slider: 0, end: 1 },
  { stage: 5, quest: 'swahili_biology', answer: 2, slider: 0, end: 1 },
  { stage: 6, quest: 'yunnan_biology', answer: 1, slider: 0, end: 1 },
];

for (const b of QUEST_BENCHES) {
  for (const [name, viewport, touch] of VIEWPORTS) {
    test.describe(`stage ${b.stage} ${name}`, () => {
      test.use({ viewport, hasTouch: touch, isMobile: touch });

      test(`stage ${b.stage} predict, test, name (${name})`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await openLab(page);
        const press = presser(page, touch);
        await page.evaluate(({ quest, stage }) => {
          const { registry } = window.__phaserGame;
          const state = registry.get('gameState') || {};
          const earlier = ['alpine_microbes', 'protein_folding', 'water_retention', 'membrane_transport', 'coral_reef']
            .slice(0, Math.max(0, stage - 1));
          const completed = Object.fromEntries(earlier.map((id) => [id, true]));
          registry.set('gameState', {
            ...state,
            completedQuests: [...(state.completedQuests || []), quest, 'andes_biology'],
            bioLab: { completed },
          });
          window.__phaserGame.scene.getScene('BioLabScene')._render();
        }, b);
        const shot = (n) => page.screenshot({ path: `${SHOTS}/s${b.stage}-${name}-${n}.png` });

        await press(await at(page, `station_${b.stage}`));
        expect((await bench(page)).step).toBe('predict');
        await shot('1-predict');

        await press(await at(page, `bench_choice_${b.answer}`));
        expect((await bench(page)).step).toBe('test');
        await shot('2-test');

        const row = await scene(page, (s, i) => s.layout[`bench_slider_${i}`], b.slider);
        // A hair past the goal, so rounding never leaves it one short.
        const v = b.end > 0.9 ? 100 : b.end * 100 - 1;
        await press(await at(page, `bench_slider_${b.slider}`,
          (24 + ((row.w - 48) * v) / 100) / row.w, (row.h / 2 + 12) / row.h));
        expect((await bench(page)).step).toBe('name');
        await shot('3-named');

        if (await scene(page, (s) => !!s._module.toggle)) {
          await press(await at(page, 'bench_switch'));
          expect((await bench(page)).switchOn).toBe(true);
          await shot('4-switched');
        }
        expect(errors).toEqual([]);
      });
    });
  }
}

test('keyboard only, then back to the garage and in again', async ({ page }) => {
  await openLab(page);
  const key = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(80); };
  await key('Enter');
  await key('2');
  for (let i = 0; i < 7; i += 1) await key('ArrowRight'); // 20 -> 55
  for (let i = 0; i < 9; i += 1) await key('ArrowRight'); // 55 -> 100
  expect((await bench(page)).step).toBe('name');
  await key('Escape');
  await key('Escape');
  await active(page, 'ZuzuGarageScene');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/garage-door.png` });
  await page.keyboard.press('e', { delay: 120 });
  await active(page, 'BioLabScene');
});

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`banner ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`a banner waits until the child leaves the lab (${name})`, async ({ page }) => {
      test.setTimeout(90_000);
      await openLab(page);
      await presser(page, touch)(await at(page, 'station_0'));
      await page.evaluate(() => window.__phaserGame.registry.set('mcpAlert', {
        id: 'e2e_banner', message: 'Continue your adventure.', severity: 'info',
      }));
      await page.waitForTimeout(800);
      // Counted once: a retrying check would pass when the banner expired.
      expect(await page.locator('.game-toast').count()).toBe(0);
      // Longer than a banner lives: it is held, not thrown away.
      await page.waitForTimeout(6500);
      await page.evaluate(() => window.__phaserGame.scene.getScene('BioLabScene').leaveScene());
      await active(page, 'ZuzuGarageScene');
      await expect(page.locator('.game-toast')).toContainText('Continue your adventure.');
    });
  });
}

/** The colour of the middle of each choice card's left edge. */
async function choiceEdges(page) {
  const edges = [];
  for (const i of [0, 1, 2]) {
    const p = await at(page, `bench_choice_${i}`, 0, 0.5);
    const shot = await page.screenshot({ clip: { x: p.x, y: p.y, width: 1, height: 1 } });
    edges.push(shot.toString('base64'));
  }
  return edges;
}

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`no pre-selected answer ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`all three choices look alike until a key is used (${name})`, async ({ page }) => {
      await openLab(page);
      await presser(page, touch)(await at(page, 'station_0'));
      const fresh = await choiceEdges(page);
      expect(new Set(fresh).size).toBe(1);

      // The first key only shows the ring; it does not answer.
      await page.keyboard.press('Enter', { delay: 120 });
      await page.waitForTimeout(150);
      expect((await bench(page)).step).toBe('predict');
      const ringed = await choiceEdges(page);
      expect(ringed[0]).not.toBe(fresh[0]);
      expect(ringed[1]).toBe(fresh[1]);
    });
  });
}

/** Open a quest bench directly, at its guess step. */
async function openBench(page, stage, quest) {
  await page.evaluate(([n, id]) => {
    const s = window.__phaserGame.scene.getScene('BioLabScene');
    const earlier = ['alpine_microbes', 'protein_folding', 'water_retention', 'membrane_transport', 'coral_reef']
      .slice(0, Math.max(0, n - 1));
    s.registry.set('gameState', {
      ...s.registry.get('gameState'),
      completedQuests: [id, 'andes_biology'],
      bioLab: { completed: Object.fromEntries(earlier.map((key) => [key, true])) },
    });
    s._openStation(n);
  }, [stage, quest]);
  await page.waitForTimeout(200);
}

const LABELS = [
  [1, 'andes_biology', ['UV', 'Higher dot = more alive']],
  [2, 'anatolia_biology', ['heat', 'helpers']],
  [3, 'zagros_biology', ['white = salt', 'sweet stuff']],
  [4, 'arabia_biology', ['doors', 'tiny pieces', 'start']],
];

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`labels ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`drawn objects are named (${name})`, async ({ page }) => {
      await openLab(page);
      for (const [stage, quest, words] of LABELS) {
        await openBench(page, stage, quest);
        const texts = await scene(page, (s) => s._parts.filter((p) => p.type === 'Text').map((p) => {
          const b = p.getBounds();
          return { text: p.text, x: b.x, y: b.y, r: b.right, b: b.bottom };
        }));
        for (const word of words) {
          const label = texts.find((t) => t.text === word);
          expect(label, `stage ${stage}: ${word}`).toBeTruthy();
          const hit = texts.filter((t) => t !== label
            && t.x < label.r && label.x < t.r && t.y < label.b && label.y < t.b);
          expect(hit.map((t) => t.text), `stage ${stage}: ${word} is clear of other words`).toEqual([]);
        }
        await page.screenshot({ path: `${SHOTS}/s${stage}-${name}-labels.png` });
        await scene(page, (s) => s._closeBench());
      }
    });
  });
}

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`header ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`each naming line is clear of the title and the bench (${name})`, async ({ page }) => {
      await openLab(page);
      for (const b of QUEST_BENCHES) {
        await openBench(page, b.stage, b.quest);
        const bad = await scene(page, (s) => {
          s._bench = { ...s._bench, step: 'name', guess: 0 };
          s._render();
          const [title, line] = s._parts.filter((p) => p.type === 'Text').map((p) => p.getBounds());
          const slider = s.layout.bench_slider_0;
          return {
            title: line.y < title.bottom - 4,
            slider: line.bottom > slider.y - slider.h / 2 + 2 && line.right > slider.x - slider.w / 2,
          };
        });
        expect(bad, `stage ${b.stage}`).toEqual({ title: false, slider: false });
        await scene(page, (s) => s._closeBench());
      }
    });
  });
}

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`locked cards ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`a locked card is a lock and a place; a tap says how to open it (${name})`, async ({ page }) => {
      await openLab(page);
      const texts = () => scene(page, (s) => s._parts.filter((p) => p.type === 'Text').map((p) => p.text));
      const before = await texts();
      expect(before.filter((t) => t === 'Locked')).toHaveLength(7);
      expect(before.join('|')).not.toMatch(/unlock|Alpine Microbe/);

      await presser(page, touch)(await at(page, 'station_1'));
      expect(await bench(page)).toBeFalsy();
      expect(await texts()).toContain(
        'Complete the Andes biology quest to unlock this module. (A module is a lab bench.)');
      const clear = await scene(page, (s) => {
        const [title, line] = s._parts.filter((p) => p.type === 'Text').map((p) => p.getBounds());
        const card = s.layout.station_0;
        return line.y >= title.bottom - 4 && line.bottom <= card.y - card.h / 2 + 2;
      });
      expect(clear).toBe(true);
      await page.screenshot({ path: `${SHOTS}/${name}-5-locked-tap.png` });
    });
  });
}

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`cards ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`notebook and garage words sit inside their cards (${name})`, async ({ page }) => {
      await openLab(page);
      const tight = [];
      for (const b of [{ stage: 0 }, ...QUEST_BENCHES]) {
        await openBench(page, b.stage, b.quest || 'none');
        tight.push(...await scene(page, (s, stage) => {
          s._bench = { ...s._bench, step: 'name', guess: 0 };
          s._render();
          const texts = s._parts.filter((p) => p.type === 'Text');
          return ['card_notebook', 'card_garage'].map((key, i) => {
            const card = s.layout[key];
            const t = texts.find((p) => p.text.startsWith(i ? "Zuzu's garage card" : "Jamilla's notebook"));
            const box = t.getBounds();
            // 5px of air above and below the words.
            const room = Math.min(box.y - (card.y - card.h / 2), card.y + card.h / 2 - box.bottom);
            return room < 5 ? `stage ${stage} ${key}: ${Math.round(room)}` : null;
          }).filter(Boolean);
        }, b.stage));
        await scene(page, (s) => s._closeBench());
      }
      expect(tight).toEqual([]);
    });
  });
}

test('turning a phone keeps the bench and the guess', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLab(page);
  await page.keyboard.press('Enter', { delay: 120 });
  await page.keyboard.press('2', { delay: 120 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () => window.__phaserGame.scene.getScene('BioLabScene').layout.room.h === 380,
  );
  await page.waitForTimeout(500);
  expect((await bench(page)).step).toBe('test');
});

for (const [name, viewport, touch] of VIEWPORTS) {
  test.describe(`naming line ${name}`, () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch });

    test(`no naming line runs into the title, the lab tag or a control (${name})`, async ({ page }) => {
      await openLab(page);
      const bad = [];
      for (const b of [{ stage: 0 }, ...QUEST_BENCHES]) {
        await openBench(page, b.stage, b.quest || 'none');
        const found = await scene(page, (s, stage) => {
          s._bench = { ...s._bench, step: 'name', guess: 0 };
          s._render();
          const cam = s.cameras.main;
          const rect = s.game.canvas.getBoundingClientRect();
          const onPage = (b) => ({
            left: rect.x + (b.x - cam.worldView.x) * cam.zoom,
            top: rect.y + (b.y - cam.worldView.y) * cam.zoom,
            right: rect.x + (b.right - cam.worldView.x) * cam.zoom,
            bottom: rect.y + (b.bottom - cam.worldView.y) * cam.zoom,
          });
          const texts = s._parts.filter((p) => p.type === 'Text');
          const line = texts.find((p) => p.text === s._module.concept);
          const title = texts.find((p) => p.text === s._module.title);
          const a = onPage(line.getBounds());
          const others = [['title', onPage(title.getBounds())]];
          for (const el of document.querySelectorAll('[data-testid="zone-label"], button')) {
            const r = el.getBoundingClientRect();
            if (r.width && r.height) others.push([el.textContent.trim() || el.title || 'button', r]);
          }
          for (const key of Object.keys(s.layout).filter((k) => /^bench_(plant|slider_\d|switch)$/.test(k))) {
            const i = Number(key.split('_')[2]);
            if (key === 'bench_switch' && !s._module.toggle) continue;
            if (key.startsWith('bench_slider') && !s._module.sliders[i]) continue;
            const o = s.layout[key];
            others.push([key, onPage({ x: o.x - o.w / 2, y: o.y - o.h / 2, right: o.x + o.w / 2, bottom: o.y + o.h / 2 })]);
          }
          return others
            .filter(([, o]) => a.left < o.right && o.left < a.right && a.top < o.bottom && o.top < a.bottom)
            .map(([what, o]) => `stage ${stage}: ${what} (${Math.round(Math.min(a.bottom, o.bottom) - Math.max(a.top, o.top))}px)`);
        }, b.stage);
        bad.push(...found);
        if (b.stage === 4) await page.screenshot({ path: `${SHOTS}/${name}-6-membrane-named.png` });
        await scene(page, (s) => s._closeBench());
      }
      expect(bad).toEqual([]);
    });
  });
}
