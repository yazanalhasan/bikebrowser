/**
 * Lighting and atmosphere (Phaser 4, WebGL only).
 *
 * Everything here is optional dressing over finished art. On a Canvas
 * renderer, with the low-effects switch on, or if a call is missing,
 * the lights, lamps and colour grade return null and the scene looks
 * the way it did before; nothing in the game may depend on a light or
 * a filter being there. The water glints and the pickup sparkles are
 * plain painted sprites, not lights, so they draw on every renderer.
 *
 * The low-effects switch. Lights are not free: on a software renderer
 * the Copper Mine at 1280x720 went from about 17 ms a frame to about
 * 49 ms with its five lanterns. So lights turn themselves off:
 *   - `?lowfx` in the address turns them off from the start;
 *   - a lit scene watches its own frame time, and if the average over
 *     `FRAME_WATCH.frames` frames stays above `FRAME_WATCH.limitMs` the
 *     lights and the grade are taken off there and then, and stay off
 *     for the rest of the visit to the game.
 * A screen that is itself held to 30 frames a second also trips this.
 * That is the safe side: the game looks as it did before P3.
 *
 * Rules this file keeps (overnight brief, P3):
 *   - Lights are Phaser 4 lights with an explicit z, on objects that
 *     asked for them with `setLighting(true)`. No normal maps: none
 *     exist, so a lit sprite is shaded flat, brighter near a lamp.
 *   - No Glow, Bloom or Blur filters at all. A full-scene one turns
 *     pixel art to mush, and even a Glow on five 32 px lanterns cost
 *     170 ms a frame on a software renderer (measured, 1280x720): each
 *     filtered object is its own off-screen pass. A lamp reads as lit
 *     because it is left out of the room's shading and the floor round
 *     it brightens.
 *   - Lighting a floor is not free either. The garage's floor and wall
 *     plates, lit by four lamps, took a software-rendered frame from
 *     16.7 ms to 38 ms; lighting only its props costs nothing that can
 *     be measured. `ground: false` says so per scene.
 *   - No new drawn shapes. Sparkles are the painted `act1.fx.sparkle`.
 *   - Text is never lit and never filtered, so outlines and labels
 *     stay as readable as they were.
 *   - No plant sway. Swaying a plant means turning its picture a degree
 *     or two, and a turned Image does not draw whole here: with this
 *     game's settings (pixelArt, roundPixels, whole-number zoom) one of
 *     the quad's two triangles drops out on some frames, so half a
 *     tree's crown blinks away (seen on the Lake Edge cottonwood at
 *     0.2 to 0.8 degrees, captures p3/wip/lake-s.png). Until that is
 *     understood, plants stand still.
 */

/** Phaser.WEBGL by value; this module has no Phaser import. */
const WEBGL = 2;

/** Most lights a scene may have near one camera (engine default is 10). */
export const MAX_SCENE_LIGHTS = 8;

/**
 * Per-scene settings. A scene not listed here gets nothing.
 *
 * `ambient` is what an unlit corner is multiplied by: 0xffffff leaves
 * the art exactly as painted and lights only add to it. `ground: false`
 * keeps the tiled floor and walls out of the lighting (see above).
 */
export const ATMOSPHERE = Object.freeze({
  ZuzuGarageScene: Object.freeze({ ambient: 0xffffff, ground: false }),
  CopperMineScene: Object.freeze({ ambient: 0xb4a698 }),
  LakeEdgeScene: Object.freeze({ grade: Object.freeze({ saturate: 0.1, brightness: 1.02 }) }),
});

/** When a lit scene gives its lights up (see the top of this file). */
export const FRAME_WATCH = Object.freeze({ limitMs: 20, frames: 120, warmupMs: 1500, hitchMs: 250 });

/** Registry key: true once lights were turned off for being too slow. */
export const LOW_FX_KEY = 'lowFx';

/** True when lights and grades are switched off (address or frame time). */
export function lowFx(scene) {
  if (scene?.registry?.get?.(LOW_FX_KEY)) return true;
  try {
    const search = globalThis.location?.search;
    return Boolean(search && new URLSearchParams(search).has('lowfx'));
  } catch {
    return false;
  }
}

/** True when this scene can draw lights and filters at all. */
export function canLight(scene) {
  const renderer = scene?.sys?.game?.renderer;
  return Boolean(renderer && renderer.type === WEBGL && scene.lights) && !lowFx(scene);
}

/**
 * A frame-time judge with no Phaser in it. Feed it each frame's
 * milliseconds; it answers true once, when a whole window of frames
 * after the warm-up averaged over the limit. Long hitches (a tab that
 * was hidden, a load) are not counted.
 */
export function makeFrameWatch(opts = {}) {
  const { limitMs, frames, warmupMs, hitchMs } = { ...FRAME_WATCH, ...opts };
  let elapsed = 0;
  let sum = 0;
  let n = 0;
  let done = false;
  return (delta) => {
    if (done || !(delta > 0) || delta > hitchMs) return false;
    elapsed += delta;
    if (elapsed < warmupMs) return false;
    sum += delta;
    n += 1;
    if (n < frames) return false;
    const mean = sum / n;
    sum = 0;
    n = 0;
    if (mean <= limitMs) return false;
    done = true;
    return true;
  };
}

/**
 * Take this scene's lights and grade off, now, and remember it so the
 * next scene does not put them on. The art is then drawn as painted.
 */
export function dropAtmosphere(scene) {
  scene?.registry?.set?.(LOW_FX_KEY, true);
  if (!scene) return false;
  const walk = (list) => {
    for (const obj of list || []) {
      if (obj.type === 'Container' && Array.isArray(obj.list)) walk(obj.list);
      else if (typeof obj.setLighting === 'function') obj.setLighting(false);
    }
  };
  if (scene._atmosphereLit) {
    walk(scene.children?.list);
    scene.lights?.disable?.();
    scene._atmosphereLit = false;
  }
  if (scene._atmosphereGrade) {
    scene.cameras?.main?.filters?.internal?.remove?.(scene._atmosphereGrade, true);
    scene._atmosphereGrade = null;
  }
  return true;
}

/**
 * Watch a scene that has lights or a grade, and drop them if it runs
 * slow. Does nothing for a scene with neither.
 */
export function watchFrameTime(scene, opts) {
  if (!scene?._atmosphereLit && !scene?._atmosphereGrade) return null;
  const tooSlow = makeFrameWatch(opts);
  const onUpdate = (_time, delta) => {
    if (!tooSlow(delta)) return;
    scene.events.off('update', onUpdate);
    dropAtmosphere(scene);
    // eslint-disable-next-line no-console
    console.info(`[${scene.scene?.key}] lights off: frames were averaging over ${(opts?.limitMs ?? FRAME_WATCH.limitMs)} ms`);
  };
  scene.events.on('update', onUpdate);
  scene.events.once('shutdown', () => scene.events.off('update', onUpdate));
  return onUpdate;
}

/** Should this object take light? Pictures yes; text, shapes and the sky no. */
export function takesLight(obj, ground = true) {
  if (!obj || typeof obj.setLighting !== 'function') return false;
  if (!['Image', 'Sprite', 'TileSprite'].includes(obj.type)) return false;
  if (!ground && obj.type === 'TileSprite') return false;
  if (typeof obj.name === 'string' && obj.name.startsWith('parallax:')) return false;
  if (obj.getData?.('unlit')) return false;
  return true;
}

/**
 * Turn the scene's lights on. Returns false (and does nothing) where
 * lighting is not available.
 */
export function enableLighting(scene, ambient = 0xffffff, ground = true) {
  if (!canLight(scene)) return false;
  scene.lights.enable();
  scene.lights.setAmbientColor(ambient);
  scene._atmosphereLit = true;
  scene._atmosphereGround = ground !== false;
  return true;
}

/** Light one object if the scene is lit. Safe to call on anything. */
export function lightObject(scene, obj) {
  if (!scene?._atmosphereLit || !takesLight(obj, scene._atmosphereGround)) return obj;
  obj.setLighting(true);
  return obj;
}

/** Light every picture already in the scene, containers included. */
export function lightScene(scene) {
  if (!scene?._atmosphereLit) return 0;
  let n = 0;
  const walk = (list) => {
    for (const obj of list) {
      if (obj.type === 'Container' && Array.isArray(obj.list)) walk(obj.list);
      else if (takesLight(obj, scene._atmosphereGround)) { obj.setLighting(true); n += 1; }
    }
  };
  walk(scene.children.list);
  return n;
}

/**
 * A lamp: a warm point light with a height. `flicker` makes it breathe
 * like a flame (the light's strength, not an extra drawn shape).
 *
 * @returns {Phaser.GameObjects.Light|null}
 */
export function addLamp(scene, x, y, opts = {}) {
  if (!scene?._atmosphereLit) return null;
  if ((scene.lights.lights?.length || 0) >= MAX_SCENE_LIGHTS) return null;
  const {
    color = 0xffc66b, radius = 150, intensity = 1, z = radius * 0.35, flicker = false,
  } = opts;
  const light = scene.lights.addLight(x, y, radius, color, intensity, z);
  if (flicker) {
    scene.tweens.add({
      targets: light,
      intensity: intensity * 0.82,
      duration: 900 + Math.round(Math.random() * 500),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  return light;
}

/**
 * A colour grade on the main camera: under the HUD (which is HTML) and
 * over the whole world. Small numbers only; the art's own colours are
 * the look.
 */
export function applyGrade(scene, grade) {
  if (!grade || !canLight(scene)) return null;
  const list = scene.cameras?.main?.filters?.internal;
  if (!list || typeof list.addColorMatrix !== 'function') return null;
  const filter = list.addColorMatrix();
  scene._atmosphereGrade = filter;
  const matrix = filter.colorMatrix;
  if (!matrix) return filter;
  if (typeof grade.saturate === 'number') matrix.saturate(grade.saturate, true);
  if (typeof grade.brightness === 'number') matrix.brightness(grade.brightness, true);
  return filter;
}

/**
 * Glints on water: the painted sparkle, fading in and out at fixed
 * spots inside a rectangle. `spots` are fractions of the rectangle so
 * the layout is the same on every visit.
 */
export function addWaterGlints(scene, key, rect, spots, opts = {}) {
  if (!scene.textures?.exists?.(key)) return [];
  const { size = 14, depth = 1, alpha = 0.85 } = opts;
  return spots.map(([fx, fy], i) => {
    const img = scene.add.image(
      Math.round(rect.x + rect.w * fx), Math.round(rect.y + rect.h * fy), key,
    );
    img.setDisplaySize(size, size).setDepth(depth).setAlpha(0);
    img.setData('unlit', true);
    img.setName('fx:glint');
    scene.tweens.add({
      targets: img,
      alpha,
      duration: 700,
      delay: 400 + i * 530,
      hold: 250,
      yoyo: true,
      repeat: -1,
      repeatDelay: 1800 + (i % 3) * 650,
      ease: 'Sine.easeInOut',
    });
    return img;
  });
}

/** A few painted sparkles flying out from a pickup, then gone. */
export function sparkleBurst(scene, key, x, y, opts = {}) {
  if (!scene.textures?.exists?.(key)) return [];
  const { count = 5, size = 14, depth = 9000, reach = 26 } = opts;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    const img = scene.add.image(x, y, key).setDisplaySize(size, size).setDepth(depth);
    img.setData('unlit', true);
    img.setName('fx:sparkle');
    scene.tweens.add({
      targets: img,
      x: Math.round(x + Math.cos(angle) * reach),
      y: Math.round(y + Math.sin(angle) * reach),
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => img.destroy(),
    });
    out.push(img);
  }
  return out;
}
