/**
 * The game samples every texture NEAREST (pixelArt). Below 1x, as on an
 * upright phone, that drops whole rows and columns out of text: at 375x667
 * "SLATE" read as "SI AII" (card #951). Smooth a scene's text there, and
 * leave it crisp at 1x and above.
 */

// Phaser.Textures.FilterMode by value, so this module loads without Phaser.
export const LINEAR_FILTER = 0;
export const NEAREST_FILTER = 1;

/**
 * Covers the text already in the scene and whatever is added later.
 *
 * @param {Phaser.Scene} scene
 * @param {() => number} getZoom the camera zoom the scene is fitted at
 * @returns {() => void} call when the zoom may have changed
 */
export function smoothTextBelowOneX(scene, getZoom) {
  let filter = NEAREST_FILTER;
  // Phaser re-uploads the canvas as NEAREST on every redraw (setText, a new
  // size or colour), so the filter has to be put back after each one.
  const hooked = new WeakSet();
  const keep = (text) => {
    if (hooked.has(text)) return;
    hooked.add(text);
    const redraw = text.updateText;
    text.updateText = function updateText(...args) {
      const result = redraw.apply(this, args);
      this.texture.setFilter(filter);
      return result;
    };
  };
  const apply = (obj) => {
    if (obj.type === 'Container') obj.list.forEach(apply);
    else if (obj.type === 'Text') {
      keep(obj);
      obj.texture.setFilter(filter);
    }
  };
  const refit = () => {
    filter = getZoom() < 1 ? LINEAR_FILTER : NEAREST_FILTER;
    scene.children.list.forEach(apply);
  };
  refit();
  scene.events.on('addedtoscene', apply);
  scene.events.once('shutdown', () => scene.events.off('addedtoscene', apply));
  return refit;
}
