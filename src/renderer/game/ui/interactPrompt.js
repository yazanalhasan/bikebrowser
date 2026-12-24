/**
 * Interact Prompt — formats clear, compact interaction prompts for both
 * keyboard+mouse ("E / Click · Talk") and touch/phone ("Tap · Talk").
 */

/**
 * Detect whether a Phaser scene is running in a touch/phone prompt mode.
 * @param {object} [scene]
 * @returns {boolean}
 */
export function isTouchPromptMode(scene) {
  const touch = Boolean(scene?.sys?.game?.device?.input?.touch);
  const width = scene?.cameras?.main?.width;
  if (touch && typeof width === 'number' && width <= 640) return true;
  if (touch && typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches) {
    return true;
  }
  return false;
}

/**
 * Format an action label ("Talk", "Interact", "Enter") with clear input cues.
 * @param {string} [action='Interact']
 * @param {{ isTouch?: boolean, scene?: object }} [options]
 * @returns {string}
 */
export function formatInteractPrompt(action = 'Interact', options = {}) {
  const label = (action && String(action).trim()) || 'Interact';
  const isTouch = typeof options.isTouch === 'boolean'
    ? options.isTouch
    : isTouchPromptMode(options.scene);
  return isTouch ? `Tap · ${label}` : `E / Click · ${label}`;
}
