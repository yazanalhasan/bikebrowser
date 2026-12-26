/**
 * The rectangle a painting takes to cover what the camera shows of a room.
 *
 * The room is centred on screen (a contain fit), so the painting is too. It
 * covers the view and the room with its own proportions kept, which scales a
 * large painting down instead of showing a magnified corner of it.
 *
 * @returns {{x:number, y:number, w:number, h:number}} world pixels, top-left
 */
export function coverRect({ viewWidth, viewHeight, worldWidth, worldHeight, artWidth, artHeight }) {
  const scale = Math.max(
    Math.max(viewWidth, worldWidth) / artWidth,
    Math.max(viewHeight, worldHeight) / artHeight,
  );
  const w = artWidth * scale;
  const h = artHeight * scale;
  return { x: (worldWidth - w) / 2, y: (worldHeight - h) / 2, w, h };
}
