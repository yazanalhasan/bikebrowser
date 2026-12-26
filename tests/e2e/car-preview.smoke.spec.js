/**
 * The car build on its dev preview route, played with the mouse and, at phone
 * size, real touch taps. The player's save must come out exactly as it went
 * in. Screenshots go to BB_SHOT_DIR (default test-results/car).
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../quietTest.js';

const SHOT_DIR = process.env.BB_SHOT_DIR || path.join('test-results', 'car');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const PLAYER_KEY = 'bikebrowser_game_save';
const PREVIEW_KEY = 'bikebrowser_car_preview_save';
const PLAYER_SAVE = '{"version":8,"zuzubucks":40,"inventory":["wrench"]}';

const SIZES = [
  { name: 'desktop', use: { viewport: { width: 1280, height: 720 }, hasTouch: false, isMobile: false } },
  { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  { name: 'sideways', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
];

/** `c` choose, `s` slide to a value, `t` test, `p` a picture, `n` the next quest. */
const SCRIPTS = {
  cooling: {
    steps: [['p', '1-guess'], ['c', 'choiceA'], ['p', '2-feedback'], ['t'], ['p', '3-hot'], ['s', 'slider', 58], ['t'], ['p', '4-good'],
      ['c', 'choiceB'], ['s', 'camelSlider', 55], ['p', '5-done']],
    done: (save) => save.carBuild.quests.cooling.named,
  },
  braking: {
    steps: [['p', '1-guess'], ['c', 'choiceA'], ['t'], ['p', '2-rear-lock'], ['s', 'slider', 40], ['t'], ['p', '3-good'], ['c', 'choiceA'], ['p', '4-done']],
    done: (save) => save.carBuild.quests.braking.named,
  },
  suspension: {
    steps: [['p', '1-guess'], ['c', 'choiceB'], ['t'], ['p', '2-bend'], ['s', 'slider', 100], ['t'], ['p', '3-stiff'],
      ['s', 'slider', 45], ['t'], ['t'], ['p', '4-good'], ['c', 'choiceB'], ['p', '5-done']],
    done: (save) => save.carBuild.quests.suspension.named,
  },
  dream: {
    steps: [['p', '1-offer'], ['c', 'choiceA'], ['p', '2-cannot'], ['p', '3-tools'], ['c', 'choiceB'], ['p', '4-chosen']],
    done: (save) => save.carBuild.frame === 'buildable',
  },
  stiffness: {
    steps: [['p', '1-offer'], ['c', 'choiceA'], ['t'], ['p', '2-backward'], ['s', 'slider', 40], ['s', 'slider2', 70], ['t'],
      ['p', '3-good'], ['c', 'choiceA'], ['p', '4-done']],
    done: (save) => save.carBuild.quests.stiffness.named,
  },
  voltage: {
    steps: [['p', '1-offer'], ['c', 'choiceA'], ['c', 'choiceA'], ['p', '2-heat-400'], ['c', 'choiceB'], ['p', '3-heat-800'],
      ['c', 'choiceA'], ['p', '4-goal'], ['c', 'choiceA'], ['p', '5-fit'], ['c', 'choiceB'], ['p', '6-done']],
    done: (save) => save.carBuild.quests.voltage.named && save.spaceship_power?.volts === 400,
  },
  aero: {
    steps: [['t'], ['p', '1-boxy'], ['s', 'slider', 100], ['t'], ['p', '2-no-room'], ['s', 'slider', 55], ['t'], ['p', '3-chosen']],
    done: (save) => save.carBuild.shape === 55,
  },
};

async function open(page, quest) {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [PLAYER_KEY, PLAYER_SAVE]);
  await page.goto(`/preview-car?quest=${quest}`);
  await ready(page, quest);
}

/** Input is aimed through the camera matrix, which exists once a few frames have drawn. */
async function ready(page, quest) {
  await page.waitForFunction((id) => window.__carPreview?.loop.frame > 10
    && window.__carPreview.scene.getScene(`CarQuest-${id}`)?.scene.isActive(), quest);
}

const ask = (page, quest, method) => page.evaluate(([id, m]) => window.__carPreview.scene.getScene(`CarQuest-${id}`)[m](), [quest, method]);
/** Phaser acts on input at its next step, so let two go by before looking. */
const settle = async (page) => {
  const frame = await page.evaluate(() => window.__carPreview.loop.frame);
  await page.waitForFunction((from) => window.__carPreview.loop.frame >= from + 2, frame);
};
const save = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PREVIEW_KEY);

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use(size.use);

    for (const [quest, script] of Object.entries(SCRIPTS)) {
      test(`${quest} plays through`, async ({ page }) => {
        const problems = [];
        page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
        page.on('console', (m) => { if (m.type() === 'error' && !/UX audit/.test(m.text())) problems.push(m.text()); });
        page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
        await open(page, quest);

        const press = async (name, fx = () => 0.5) => {
          const c = (await ask(page, quest, 'debugControls'))[name];
          expect(c, `control ${name}`).toBeTruthy();
          expect(c.h, `${name} tap height`).toBeGreaterThanOrEqual(44);
          const x = c.x + c.w * fx(c);
          const y = c.y + c.h / 2;
          if (size.use.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
          await settle(page);
        };
        const fits = async () => expect(await ask(page, quest, 'debugOverflow')).toEqual([]);
        /** Read every waiting line, one press each. */
        const drain = async () => {
          for (let i = 0; i < 20; i += 1) {
            const v = await ask(page, quest, 'debugView');
            await fits();
            if (!v.next) return;
            await press('next');
          }
          throw new Error('the lines never ended');
        };

        for (const [step, [verb, arg, value]] of script.steps.entries()) {
          if (verb === 'p') {
            await fits();
            await page.screenshot({ path: path.join(SHOT_DIR, `${size.name}-${quest}-${arg}.png`) });
            continue;
          }
          await drain();
          // the screen the child presses on: choices, sliders and buttons
          await page.screenshot({ path: path.join(SHOT_DIR, `${size.name}-${quest}-press-${String(step).padStart(2, '0')}.png`) });
          if (verb === 'c') await press(arg);
          if (verb === 't') await press('testButton');
          if (verb === 's') await press(arg, (c) => (c.h * 1.5 + (c.w - c.h * 3) * (value / 100)) / c.w);
        }
        await drain();
        await expect.poll(async () => script.done(await save(page))).toBeTruthy();
        expect(await page.evaluate((key) => localStorage.getItem(key), PLAYER_KEY)).toBe(PLAYER_SAVE);
        expect(problems).toEqual([]);
      });
    }
  });
}

test('cooling plays with the keyboard alone and stays done after a reload', async ({ page }) => {
  await open(page, 'cooling');
  const view = () => ask(page, 'cooling', 'debugView');
  const key = async (name) => { await page.keyboard.press(name); await settle(page); };
  const drain = async () => {
    for (let i = 0; i < 20 && (await view()).next; i += 1) await key('Enter');
  };
  await drain();
  await key('ArrowDown');
  await key('Enter'); // the second guess
  await expect.poll(async () => (await save(page))?.carBuild.quests.cooling.prediction).toBe('false');
  await drain();
  for (let i = 0; i < 12; i += 1) await key('ArrowRight'); // slider 10 -> 58
  await key('ArrowDown'); // test
  await key('Enter');
  await expect.poll(async () => (await save(page)).carBuild.quests.cooling.setting).toBe(58);
  await drain();
  await key('ArrowDown');
  await key('Enter'); // the second sentence
  await expect.poll(async () => (await save(page)).carBuild.quests.cooling.named).toBe(true);
  await page.reload();
  await ready(page, 'cooling');
  expect((await view()).done).toBe(true);
  expect(await page.evaluate((key) => localStorage.getItem(key), PLAYER_KEY)).toBe(PLAYER_SAVE);
});

for (const size of SIZES) {
  test(`${size.name}: the close button leaves the car build`, async ({ page }) => {
    await page.setViewportSize(size.use.viewport);
    await open(page, 'braking');
    const close = (await ask(page, 'braking', 'debugControls')).close;
    expect(close.h).toBeGreaterThanOrEqual(44);
    await page.mouse.click(close.x + close.w / 2, close.y + close.h / 2);
    await expect.poll(() => new URL(page.url()).pathname).toBe('/');
    expect(await page.evaluate((key) => localStorage.getItem(key), PLAYER_KEY)).toBe(PLAYER_SAVE);
  });
}

for (const size of SIZES) {
  test(`${size.name}: tool names sit inside their boxes`, async ({ page }) => {
    await page.setViewportSize(size.use.viewport);
    await open(page, 'dream');
    const gaps = await ask(page, 'dream', 'debugToolPadding');
    expect(gaps).toHaveLength(5);
    for (const { above, below } of gaps) {
      expect(above).toBeGreaterThanOrEqual(2);
      expect(below).toBeGreaterThanOrEqual(2);
    }
  });
}

test('the - and + buttons move a slider one step', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, 'aero');
  const tapAt = async (name, fx) => {
    const c = (await ask(page, 'aero', 'debugControls'))[name];
    await page.mouse.click(c.x + fx(c), c.y + c.h / 2);
    await settle(page);
  };
  await tapAt('next', (c) => c.w / 2);
  const drag = async () => Number((await ask(page, 'aero', 'debugView')).readout.value);
  expect(await drag()).toBe(100);
  await tapAt('slider', (c) => c.w - c.h / 2); // +
  await tapAt('slider', (c) => c.w - c.h / 2);
  expect(await drag()).toBe(95); // 8 of 100 along
  await tapAt('slider', (c) => c.h / 2); // -
  expect(await drag()).toBe(98);
});

test('turning the phone swaps the layout and keeps the visit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'braking');
  const tall = async () => (await ask(page, 'braking', 'debugControls')).next.h;
  for (const [width, height] of [[844, 390], [390, 844], [1280, 720], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(tall).toBeGreaterThanOrEqual(44);
    await expect.poll(() => ask(page, 'braking', 'debugOverflow')).toEqual([]);
    const next = (await ask(page, 'braking', 'debugControls')).next;
    expect(next.x + next.w).toBeLessThanOrEqual(width);
    expect(next.y + next.h).toBeLessThanOrEqual(height);
  }
  expect((await ask(page, 'braking', 'debugView')).lineId).toBe('car.q2.offer');
});

test('"Next quest" leads on to the next scene', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, '{"carBuild":{"quests":{},"shape":null,"frame":"buildable"}}'), PREVIEW_KEY);
  await page.goto('/preview-car?quest=dream');
  await ready(page, 'dream');
  const next = (await ask(page, 'dream', 'debugControls')).next;
  await page.mouse.click(next.x + next.w / 2, next.y + next.h / 2);
  await ready(page, 'stiffness');
  expect((await ask(page, 'stiffness', 'debugView')).lineId).toBe('car.q4.offer');
});
