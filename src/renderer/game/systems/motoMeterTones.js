/**
 * What colour each meter bar is after a test: 'good' (green), 'mid' (amber) or
 * 'bad' (red), in the order the bench shows its two meters. It follows what the
 * outcome sentence says, so a long bar is never green for a bad thing. Pure.
 */

export const METER_TONES = Object.freeze({
  // stays straight, turns quickly
  steering: { quick: ['bad', 'good'], middle: ['mid', 'mid'], steady: ['good', 'bad'] },
  // power to wheel, stall danger
  clutch: { still: ['bad', 'good'], smooth: ['good', 'good'], stall: ['bad', 'bad'] },
  // shake, engine weight
  balancer: { shaky: ['bad', 'good'], middle: ['good', 'good'], heavy: ['bad', 'bad'] },
  // back sinks, rear grip
  swingarm: { squat: ['bad', 'mid'], sweet: ['good', 'good'], lift: ['mid', 'bad'] },
});
