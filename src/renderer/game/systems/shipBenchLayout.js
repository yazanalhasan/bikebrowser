/**
 * Where a spaceship bench draws things. Before the guess the story reads
 * first, above the question, so everything under the title moves down by the
 * story's height. It goes into the space the message uses after the guess.
 * Pure: the positions come from public/layouts/ship-<quest>.layout.json.
 */

const STAYS = new Set(['panel', 'title', 'status', 'close', 'story', 'message']);

export function placeBench(objects, step) {
  if (step !== 'predict') return objects;
  const { h } = objects.story;
  return Object.fromEntries(Object.entries(objects).map(
    ([name, rect]) => [name, STAYS.has(name) ? rect : { ...rect, y: rect.y + h }],
  ));
}
