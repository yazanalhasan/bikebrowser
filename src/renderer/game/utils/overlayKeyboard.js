/**
 * Keyboard control for a full-screen Phaser exercise (ExplainerScene,
 * CognitiveQuestScene). Phaser objects are not focusable, so without this
 * Tab walked the React HUD behind the card and no key could answer.
 *
 * While the scene is up the keys below belong to it: they are taken in the
 * capture phase, so neither the DOM HUD nor the paused room sees them.
 *
 * Tab / Shift+Tab / arrows  move the focus ring
 * Enter / Space / E         press the focused thing, or pick up and drop it
 * arrows while carrying     move the carried thing
 * Escape                    put the carried thing back, else close
 */

const ARROWS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
const PRESS_KEYS = new Set(['Enter', ' ', 'e', 'E']);
const RING_PAD = 6;

/**
 * @param {Phaser.Scene} scene
 * @param {object} opts
 * @param {() => Array<object>} opts.items  focusable things, in Tab order:
 *   { id, area: {x,y,w,h} or () => area, round, press(), focus(), blur(),
 *     carry: { pickUp(), move(dx, dy), drop(), putBack() } }
 * @param {() => void} opts.close
 */
export function attachOverlayKeyboard(scene, { items, close }) {
  const ring = scene.add.graphics().setDepth(1000);
  let current = null;
  let carrying = null;

  const find = (id) => items().find((item) => item.id === id) || null;

  const draw = () => {
    ring.clear();
    if (!current) return;
    const a = typeof current.area === 'function' ? current.area() : current.area;
    const w = a.w + RING_PAD * 2;
    const h = a.h + RING_PAD * 2;
    // Dark under amber, so it reads on the white card and on the black tire.
    [[9, 0x111827], [5, 0xf59e0b]].forEach(([width, color]) => {
      ring.lineStyle(width, color, 1);
      if (current.round) ring.strokeEllipse(a.x, a.y, w, h);
      else ring.strokeRoundedRect(a.x - w / 2, a.y - h / 2, w, h, 10);
    });
  };

  const focus = (id) => {
    const next = find(id);
    if (current && current.id !== next?.id) current.blur?.();
    const changed = current?.id !== next?.id;
    current = next;
    if (changed) current?.focus?.();
    draw();
  };

  const step = (delta) => {
    const list = items();
    const at = list.findIndex((item) => item.id === current?.id);
    const from = at < 0 && delta < 0 ? 0 : at;
    focus(list[(from + delta + list.length) % list.length].id);
  };

  const release = (how) => {
    const held = carrying;
    carrying = null;
    held?.carry[how]();
    draw();
  };

  const onKey = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // A React panel or the pause menu over the exercise keeps its own keys.
    if (scene.registry.get('uiPanelOpen')) return;
    const { key } = event;
    const arrow = ARROWS[key];
    if (!arrow && key !== 'Tab' && key !== 'Escape' && !PRESS_KEYS.has(key)) return;
    event.preventDefault();
    event.stopPropagation();
    scene.registry.set('keyboardInUse', true);

    if (carrying) {
      if (arrow) carrying.carry.move(arrow[0], arrow[1]);
      else if (key === 'Escape') { release('putBack'); return; }
      else if (key === 'Tab') { release('putBack'); step(event.shiftKey ? -1 : 1); return; }
      else if (!event.repeat) { release('drop'); return; }
      draw();
      return;
    }

    if (key === 'Tab') step(event.shiftKey ? -1 : 1);
    else if (arrow) step(arrow[0] + arrow[1]);
    else if (event.repeat) return;
    else if (key === 'Escape') close();
    else if (!current) step(1);
    else if (current.carry) {
      carrying = current;
      carrying.carry.pickUp();
    } else current.press?.();
  };

  const onPointer = () => {
    scene.registry.set('keyboardInUse', false);
    if (carrying) release('putBack');
    current?.blur?.();
    current = null;
    draw();
  };

  // A HUD button left focused would otherwise take the first Space or Enter.
  document.activeElement?.blur?.();
  window.addEventListener('keydown', onKey, true);
  scene.input.on('pointerdown', onPointer);

  const detach = () => {
    window.removeEventListener('keydown', onKey, true);
    scene.input?.off('pointerdown', onPointer);
    scene.events.off('shutdown', detach);
    scene.events.off('destroy', detach);
  };
  // `destroy` too: leaving for the menu tears the game down without a shutdown.
  scene.events.once('shutdown', detach);
  scene.events.once('destroy', detach);

  return {
    focus,
    /** True once a key has been used, so mouse and touch never see a ring. */
    get active() { return Boolean(scene.registry.get('keyboardInUse')); },
  };
}
