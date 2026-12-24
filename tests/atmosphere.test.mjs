// P3: lighting and atmosphere. The rules that can be checked without a
// renderer: which objects take light, what a scene without WebGL gets
// (nothing, and no crash), and the things the brief forbids.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import {
  ATMOSPHERE, FRAME_WATCH, LOW_FX_KEY, MAX_SCENE_LIGHTS, addLamp, addWaterGlints, applyGrade,
  canLight, dropAtmosphere, enableLighting, lightObject, lightScene, lowFx, makeFrameWatch,
  sparkleBurst, takesLight, watchFrameTime,
} from '../src/renderer/game/systems/atmosphere.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function fakeObject(type, extra = {}) {
  const data = {};
  return {
    type,
    lit: false,
    setLighting(v) { this.lit = v; return this; },
    setData(k, v) { data[k] = v; return this; },
    getData(k) { return data[k]; },
    ...extra,
  };
}

function fakeScene({ webgl = true } = {}) {
  const lights = [];
  return {
    sys: { game: { renderer: { type: webgl ? 2 : 1 } } },
    lights: {
      lights,
      enabled: false,
      ambient: null,
      enable() { this.enabled = true; return this; },
      setAmbientColor(c) { this.ambient = c; return this; },
      addLight(x, y, radius, color, intensity, z) {
        const light = { x, y, radius, color, intensity, z };
        lights.push(light);
        return light;
      },
    },
    tweens: { added: [], add(cfg) { this.added.push(cfg); return cfg; } },
    children: { list: [] },
  };
}

test('pictures take light; text, shapes, the sky and anything marked unlit do not', () => {
  assert.equal(takesLight(fakeObject('Image')), true);
  assert.equal(takesLight(fakeObject('Sprite')), true);
  assert.equal(takesLight(fakeObject('TileSprite')), true);
  assert.equal(takesLight(fakeObject('Text')), false);
  assert.equal(takesLight(fakeObject('Rectangle')), false);
  assert.equal(takesLight(fakeObject('Graphics')), false);
  assert.equal(takesLight(fakeObject('Image', { name: 'parallax:drywash_sky' })), false);
  assert.equal(takesLight(fakeObject('Image').setData('unlit', true)), false);
  assert.equal(takesLight(null), false);
});

test('a scene that keeps its ground out of the lighting lights props only', () => {
  assert.equal(takesLight(fakeObject('TileSprite'), false), false);
  assert.equal(takesLight(fakeObject('Image'), false), true);
});

test('on a Canvas renderer nothing is lit, no lamp is made, and nothing throws', () => {
  const scene = fakeScene({ webgl: false });
  assert.equal(canLight(scene), false);
  assert.equal(enableLighting(scene, 0x808080), false);
  assert.equal(scene.lights.enabled, false);
  const img = fakeObject('Image');
  scene.children.list.push(img);
  assert.equal(lightScene(scene), 0);
  assert.equal(lightObject(scene, img), img);
  assert.equal(img.lit, false);
  assert.equal(addLamp(scene, 10, 10), null);
  assert.equal(applyGrade(scene, { saturate: 0.1 }), null);
});

test('a lit scene lights its pictures, containers included, and leaves text alone', () => {
  const scene = fakeScene();
  assert.equal(enableLighting(scene, 0xb4a698), true);
  assert.equal(scene.lights.ambient, 0xb4a698);
  const floor = fakeObject('TileSprite');
  const zuzu = fakeObject('Sprite');
  const label = fakeObject('Text');
  const sky = fakeObject('Image', { name: 'parallax:sky' });
  scene.children.list.push(floor, label, sky, { type: 'Container', list: [zuzu] });
  assert.equal(lightScene(scene), 2);
  assert.equal(floor.lit, true);
  assert.equal(zuzu.lit, true);
  assert.equal(label.lit, false);
  assert.equal(sky.lit, false);
});

test('a lamp has an explicit height, and a scene cannot pile lamps past the limit', () => {
  const scene = fakeScene();
  enableLighting(scene, 0xffffff);
  const lamp = addLamp(scene, 100, 50, { radius: 200, z: 60, flicker: true });
  assert.equal(lamp.z, 60);
  assert.equal(scene.tweens.added.length, 1, 'a flame breathes');
  for (let i = 0; i < 20; i += 1) addLamp(scene, i, i);
  assert.equal(scene.lights.lights.length, MAX_SCENE_LIGHTS);
  assert.ok(MAX_SCENE_LIGHTS <= 10, 'the engine keeps at most 10 lights near a camera');
});

test('glints and sparkles are the painted sparkle or nothing: no drawn stand-in', () => {
  const scene = fakeScene();
  scene.textures = { exists: () => false };
  assert.deepEqual(addWaterGlints(scene, 'act1.fx.sparkle', { x: 0, y: 0, w: 10, h: 10 }, [[0.5, 0.5]]), []);
  assert.deepEqual(sparkleBurst(scene, 'act1.fx.sparkle', 5, 5), []);
  const src = read('src/renderer/game/systems/atmosphere.js');
  assert.doesNotMatch(src, /add\.(circle|rectangle|ellipse|graphics|star)\(/);
});

test('the settings: the garage only adds light, the mine is dimmer, the Dry Wash sky is not graded', () => {
  assert.equal(ATMOSPHERE.ZuzuGarageScene.ambient, 0xffffff);
  assert.equal(ATMOSPHERE.ZuzuGarageScene.ground, false);
  const mine = ATMOSPHERE.CopperMineScene.ambient;
  for (const shift of [16, 8, 0]) {
    const channel = (mine >> shift) & 0xff;
    assert.ok(channel >= 0x90 && channel < 0xff, 'dim, but nothing a child cannot see by');
  }
  // drywash-violet and drywash-sky measure that scene's sky from screenshots.
  assert.equal(ATMOSPHERE.DryWashScene, undefined);
  for (const cfg of Object.values(ATMOSPHERE)) {
    if (!cfg.grade) continue;
    assert.ok(Math.abs(cfg.grade.saturate ?? 0) <= 0.15);
    assert.ok(Math.abs((cfg.grade.brightness ?? 1) - 1) <= 0.05);
  }
});

test('no Bloom, Blur or Glow filter anywhere in the game, and no Phaser 3 Light2D pipeline', () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|jsx)$/.test(name)) files.push(p);
    }
  };
  walk(new URL('../src/renderer/game', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  assert.ok(files.length > 50);
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /\.add(Bloom|Blur|Glow|Bokeh|TiltShift)\(/, f);
    assert.doesNotMatch(src, /setPipeline\(\s*['"]Light2D['"]/, f);
    assert.doesNotMatch(src, /\b(preFX|postFX)\b/, f);
  }
});

test('the scenes are wired: lighting before the world is built, lamps in the mine and the garage', () => {
  const base = read('src/renderer/game/scenes/LocalSceneBase.js');
  const lit = base.indexOf('enableLighting(this, atmosphere.ambient, atmosphere.ground)');
  const built = base.indexOf('this.createWorld();');
  assert.ok(lit > 0 && lit < built, 'lights are on before createWorld places props');
  assert.match(base, /return lightObject\(this, addArt\(this, key, x, y, opts\)\);/);
  assert.match(base, /lightScene\(this\);/);
  assert.match(base, /applyGrade\(this, atmosphere\?\.grade\);/);

  const mine = read('src/renderer/game/scenes/CopperMineScene.js');
  assert.match(mine, /addLamp\(this, l\.x, l\.y, \{[\s\S]*?z: \d+,[\s\S]*?flicker: true/);
  // The drawn glow disc is only the fallback where there are no lights.
  assert.ok(mine.indexOf('if (lamp) {') < mine.indexOf('this.add.circle(l.x, l.y, 30'));
  assert.match(mine, /desert_ground'[\s\S]{0,120}\?\.setData\('unlit', true\)/);

  const garage = read('src/renderer/game/scenes/ZuzuGarageScene.js');
  assert.match(garage, /for \(const fx of GARAGE_STRING_LIGHTS\)/);
  assert.match(garage, /addLamp\(this, Math\.round\(width \* fx\), 36, \{[\s\S]*?z: \d+/);

  const layout = JSON.parse(read('public/layouts/copper-mine.layout.json'));
  const lanterns = (layout.objects || layout).lanterns;
  assert.ok(lanterns.length <= MAX_SCENE_LIGHTS, `${lanterns.length} lanterns, ${MAX_SCENE_LIGHTS} lights at most`);
});

// ---- The low-effects switch (review of ea3a8bf) ----

function registry() {
  const m = new Map();
  return { get: (k) => m.get(k), set: (k, v) => { m.set(k, v); } };
}

test('a slow device loses its lights: a window of frames over the limit says so, once', () => {
  const watch = makeFrameWatch();
  let fired = 0;
  // 49 ms a frame is the software-rendered mine.
  for (let i = 0; i < 400; i += 1) if (watch(49)) fired += 1;
  assert.equal(fired, 1);
});

test('a device that keeps up keeps its lights, and a single hitch does not count', () => {
  const watch = makeFrameWatch();
  let fired = 0;
  for (let i = 0; i < 2000; i += 1) {
    if (watch(i === 700 ? 4000 : 16.7)) fired += 1;
  }
  assert.equal(fired, 0);
  // The warm-up is not judged: slow frames while the room loads are ignored.
  const warm = makeFrameWatch();
  let early = 0;
  for (let i = 0; i < 12; i += 1) if (warm(100)) early += 1;
  for (let i = 0; i < 500; i += 1) if (warm(16.7)) early += 1;
  assert.equal(early, 0);
  assert.equal(FRAME_WATCH.limitMs, 20);
});

test('once lights are dropped, no scene puts them back on', () => {
  const scene = fakeScene();
  scene.registry = registry();
  assert.equal(canLight(scene), true);
  scene.registry.set(LOW_FX_KEY, true);
  assert.equal(lowFx(scene), true);
  assert.equal(canLight(scene), false);
  assert.equal(enableLighting(scene, 0xb4a698), false);
  assert.equal(addLamp(scene, 1, 1), null);
  assert.equal(applyGrade(scene, { saturate: 0.1 }), null);
});

test('?lowfx in the address turns lights off from the start', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', { value: { search: '?lowfx' }, configurable: true });
  try {
    assert.equal(canLight(fakeScene()), false);
  } finally {
    if (had) Object.defineProperty(globalThis, 'location', had); else delete globalThis.location;
  }
  assert.equal(canLight(fakeScene()), true);
});

test('dropping takes the light off every picture, turns the lights off and removes the grade', () => {
  const scene = fakeScene();
  scene.registry = registry();
  scene.lights.disable = function disable() { this.enabled = false; return this; };
  const removed = [];
  scene.cameras = { main: { filters: { internal: {
    addColorMatrix: () => ({ colorMatrix: { saturate() {}, brightness() {} } }),
    remove: (f, destroy) => removed.push([f, destroy]),
  } } } };
  const a = fakeObject('Image');
  const b = fakeObject('Sprite');
  scene.children.list.push(a, { type: 'Container', list: [b] });
  enableLighting(scene, 0xb4a698);
  lightScene(scene);
  const grade = applyGrade(scene, { saturate: 0.1 });
  assert.equal(a.lit && b.lit, true);

  const handlers = {};
  scene.events = {
    on: (k, fn) => { handlers[k] = fn; },
    off: (k) => { delete handlers[k]; },
    once: () => {},
  };
  scene.scene = { key: 'CopperMineScene' };
  const info = console.info;
  console.info = () => {};
  try {
    watchFrameTime(scene);
    for (let i = 0; i < 400 && handlers.update; i += 1) handlers.update(0, 49);
  } finally {
    console.info = info;
  }
  assert.equal(handlers.update, undefined, 'the watch stops once it has acted');
  assert.equal(a.lit, false);
  assert.equal(b.lit, false);
  assert.equal(scene.lights.enabled, false);
  assert.deepEqual(removed, [[grade, true]]);
  assert.equal(scene.registry.get(LOW_FX_KEY), true);
  assert.equal(dropAtmosphere(null), false);
});

test('a scene with no lights and no grade is not watched', () => {
  assert.equal(watchFrameTime({ events: { on() { throw new Error('watched'); } } }), null);
  const base = read('src/renderer/game/scenes/LocalSceneBase.js');
  assert.match(base, /watchFrameTime\(this\);/);
});
