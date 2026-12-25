/**
 * The motorcycle and rider seen from behind, as points and widths. Pure.
 *
 * Everything sits along the line from where the tire touches the road (`foot`)
 * to the top of the helmet (`top`), so tilting that line leans the whole bike.
 */

export function rearBikeParts(foot, top) {
  const dx = top.x - foot.x;
  const dy = top.y - foot.y;
  const tall = Math.hypot(dx, dy);
  const up = { x: dx / tall, y: dy / tall };
  const side = { x: -up.y, y: up.x };
  // `along` is up the bike from the road, `across` is to the rider's right.
  const at = (along, across = 0) => ({
    x: foot.x + (up.x * along + side.x * across) * tall,
    y: foot.y + (up.y * along + side.y * across) * tall,
  });
  const pair = (along, across) => [at(along, -across), at(along, across)];

  return {
    tire: { from: at(0.02), to: at(0.3), width: tall * 0.17 },
    tail: { at: at(0.4), radius: tall * 0.045 },
    body: [at(0.29, -0.11), at(0.29, 0.11), at(0.48, 0.09), at(0.48, -0.09)],
    handlebar: pair(0.56, 0.34),
    grips: pair(0.56, 0.29),
    mirrors: pair(0.66, 0.34),
    legs: [-1, 1].map((s) => [at(0.48, s * 0.07), at(0.36, s * 0.16), at(0.16, s * 0.13)]),
    torso: [at(0.48, -0.09), at(0.48, 0.09), at(0.78, 0.15), at(0.78, -0.15)],
    arms: [-1, 1].map((s) => [at(0.75, s * 0.13), at(0.64, s * 0.24), at(0.56, s * 0.29)]),
    helmet: { at: at(0.89), radius: tall * 0.11 },
  };
}
