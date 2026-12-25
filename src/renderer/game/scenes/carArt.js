/**
 * Placeholder pictures for the car build, drawn in code. Everything is a
 * fraction of a layout box, so the boxes in the layout JSON place it.
 */

const C = {
  sand: 0xc9a46a, car: 0xb5523b, glass: 0x9ec7d8, tyre: 0x1c1712, white: 0xffffff, burst: 0xf2a93b, water: 0x3f8fd0,
};

const at = (box) => ({ x: (f) => box.x + box.w * f, y: (f) => box.y + box.h * f });

export function drawCar(g, box, { nose = 0 } = {}) {
  const p = at(box);
  g.fillStyle(C.sand, 1).fillRect(box.x, p.y(0.86), box.w, box.h * 0.1);
  g.fillStyle(C.car, 1).fillRect(p.x(0.08), p.y(0.5 + nose), box.w * 0.84, box.h * 0.25);
  g.fillRect(p.x(0.26), p.y(0.28 + nose), box.w * 0.4, box.h * 0.24);
  g.fillStyle(C.glass, 1).fillRect(p.x(0.3), p.y(0.33 + nose), box.w * 0.14, box.h * 0.16);
  g.fillRect(p.x(0.48), p.y(0.33 + nose), box.w * 0.14, box.h * 0.16);
  const r = Math.min(box.h * 0.12, box.w * 0.09);
  g.fillStyle(C.tyre, 1).fillCircle(p.x(0.26), p.y(0.75), r);
  g.fillCircle(p.x(0.74), p.y(0.75), r);
}

export function drawCamel(g, box) {
  const p = at(box);
  g.fillStyle(C.sand, 1);
  g.fillEllipse(p.x(0.45), p.y(0.5), box.w * 0.6, box.h * 0.36);
  g.fillEllipse(p.x(0.42), p.y(0.32), box.w * 0.26, box.h * 0.34);
  g.fillRect(p.x(0.68), p.y(0.2), box.w * 0.08, box.h * 0.34);
  g.fillEllipse(p.x(0.79), p.y(0.2), box.w * 0.22, box.h * 0.16);
  [0.22, 0.34, 0.56, 0.66].forEach((f) => g.fillRect(p.x(f), p.y(0.6), box.w * 0.05, box.h * 0.36));
}

const PICTURES = {
  cooling(g, L, art) {
    drawCar(g, L.art);
    if (!art.steam) return;
    const p = at(L.art);
    g.fillStyle(C.white, 0.6);
    [[0.82, 0.38, 0.07], [0.87, 0.24, 0.09], [0.92, 0.1, 0.07]]
      .forEach(([x, y, r]) => g.fillCircle(p.x(x), p.y(y), L.art.h * r));
  },
  braking(g, L, art) {
    drawCar(g, L.art, { nose: art.dip });
    if (!art.skid) return;
    const p = at(L.art);
    // skid marks trail behind the locked wheel; the car faces right
    const wheel = art.skid === 'rear' ? 0.26 : 0.74;
    g.fillStyle(C.tyre, 1);
    [0.2, 0.14, 0.08].forEach((back) => g.fillRect(p.x(wheel - back), p.y(0.87), L.art.w * 0.05, L.art.h * 0.05));
  },
  suspension(g, L, art) {
    drawCar(g, L.art);
    if (art.cup !== null) {
      // the more shake, the more water jumps out of the cup
      const p = at(L.picL);
      g.fillStyle(C.white, 0.9).fillRect(p.x(0.3), p.y(0.35), L.picL.w * 0.4, L.picL.h * 0.55);
      g.fillStyle(C.water, 1).fillRect(p.x(0.33), p.y(0.45 + art.cup * 0.25), L.picL.w * 0.34, L.picL.h * (0.42 - art.cup * 0.25));
      const drops = Math.round(art.cup * 8);
      for (let i = 0; i < drops; i += 1) g.fillCircle(p.x(0.15 + (i % 4) * 0.23), p.y(0.3 - (i % 3) * 0.1), L.picL.h * 0.04);
    }
    if (art.tire !== null) {
      // the less grip, the higher the tire is off the road
      const p = at(L.picR);
      const r = L.picR.h * 0.24;
      g.fillStyle(C.sand, 1).fillRect(L.picR.x, p.y(0.85), L.picR.w, L.picR.h * 0.1);
      g.fillStyle(C.tyre, 1).fillCircle(p.x(0.5), p.y(0.85) - r - L.picR.h * art.tire * 0.5, r);
      g.fillStyle(C.glass, 1).fillCircle(p.x(0.5), p.y(0.85) - r - L.picR.h * art.tire * 0.5, r * 0.4);
    }
  },
  crash(g, L, art) {
    drawCar(g, L.art);
    if (art.jolt === null) return;
    // the jolt: a burst that grows with how suddenly the car stops
    const j = at(L.picL);
    const size = Math.min(L.picL.w, L.picL.h) * (0.12 + art.jolt * 0.36);
    g.lineStyle(4, C.burst, 1);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      g.lineBetween(j.x(0.5) + Math.cos(a) * size * 0.35, j.y(0.5) + Math.sin(a) * size * 0.35,
        j.x(0.5) + Math.cos(a) * size, j.y(0.5) + Math.sin(a) * size);
    }
    // the cabin from the front, its side pushed in toward the dummy
    const p = at(L.picR);
    const push = art.bend * 0.45;
    g.lineStyle(5, C.glass, 1);
    g.beginPath();
    [[0.1, 0.9], [0.1, 0.15], [0.85, 0.15], [0.85 - push, 0.52], [0.85, 0.9], [0.1, 0.9]]
      .forEach(([x, y], i) => (i ? g.lineTo(p.x(x), p.y(y)) : g.moveTo(p.x(x), p.y(y))));
    g.strokePath();
    g.fillStyle(C.sand, 1).fillCircle(p.x(0.32), p.y(0.38), L.picR.h * 0.09);
    g.fillRect(p.x(0.27), p.y(0.5), L.picR.w * 0.1, L.picR.h * 0.3);
  },
  battery(g, L, art) {
    // one box per cell in the row: the 800 pack has twice as many
    const p = at(L.art);
    const w = L.art.w / 8;
    for (let i = 0; i < art.cells; i += 1) {
      g.fillStyle(C.water, 1).fillRect(L.art.x + i * w + 2, p.y(0.35), w - 4, L.art.h * 0.45);
      g.fillStyle(C.white, 1).fillRect(L.art.x + i * w + w * 0.35, p.y(0.28), w * 0.3, L.art.h * 0.07);
    }
  },
  aero(g, L, art) {
    // the front (right) and back slope more as the shape gets sleeker
    const p = at(L.art);
    const s = art.shape;
    g.fillStyle(C.sand, 1).fillRect(L.art.x, p.y(0.86), L.art.w, L.art.h * 0.1);
    g.fillStyle(C.car, 1).fillPoints([
      { x: p.x(0.08), y: p.y(0.75) }, { x: p.x(0.08), y: p.y(0.28 + s * 0.22) }, { x: p.x(0.12 + s * 0.2), y: p.y(0.28) },
      { x: p.x(0.9 - s * 0.35), y: p.y(0.28) }, { x: p.x(0.92), y: p.y(0.4 + s * 0.3) }, { x: p.x(0.92), y: p.y(0.75) },
    ], true);
    for (let i = 0; i < art.boxes; i += 1) {
      g.fillStyle(C.water, 1).fillRect(p.x(0.14 + (i % 4) * 0.14), p.y(0.6 - Math.floor(i / 4) * 0.16), L.art.w * 0.11, L.art.h * 0.12);
    }
    const r = Math.min(L.art.h * 0.12, L.art.w * 0.09);
    g.fillStyle(C.tyre, 1).fillCircle(p.x(0.26), p.y(0.75), r);
    g.fillCircle(p.x(0.74), p.y(0.75), r);
  },
};

export function drawArt(g, layout, art) {
  if (art) PICTURES[art.kind]?.(g, layout, art);
}
