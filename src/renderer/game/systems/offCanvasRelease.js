/**
 * Phaser is told not to listen on the window (config.js: input.windowEvents
 * false), so that a press on a DOM control over the canvas is not also a
 * press on the world under it. One thing the window listener did is still
 * needed: a mouse button that went down on the canvas and comes up over a
 * DOM control has to release, or a drag sticks. A finger needs nothing: a
 * touch ends on the element it started on.
 *
 * @returns {() => void} removes the listener
 */
export function attachOffCanvasRelease(game, target = window) {
  const onMouseUp = (event) => {
    if (event.target === game.canvas) return; // Phaser's own listener has it
    if (!game.input?.mousePointer?.isDown) return; // it did not start on the canvas
    game.input.onMouseUp(event);
  };
  target.addEventListener('mouseup', onMouseUp);
  return () => target.removeEventListener('mouseup', onMouseUp);
}
