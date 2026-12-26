/**
 * Placeholder pictures for the car build, drawn in code. Everything is a
 * fraction of a layout box, so the boxes in the layout JSON place it.
 */

const C = {
  sand: 0xc9a46a, car: 0xb5523b, glass: 0x9ec7d8, tyre: 0x1c1712, white: 0xffffff, burst: 0xf2a93b, water: 0x3f8fd0,
  paper: 0xf1e3c4, pencil: 0x5b4a3a, steel: 0xaab4bc, built: 0x7bbf5a, hot: 0xe0624a,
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
    if (art.dip) {
      // an arrow pressing down on the front: where the weight goes
      const a = at(L.art);
      g.fillStyle(C.burst, 1).fillRect(a.x(0.8), a.y(0.06), L.art.w * 0.05, L.art.h * 0.2);
      g.fillTriangle(a.x(0.765), a.y(0.26), a.x(0.885), a.y(0.26), a.x(0.825), a.y(0.42));
    }
    if (!art.skid) return;
    const p = at(L.art);
    // skid marks trail behind the locked wheel; the car faces right
    const wheel = art.skid === 'rear' ? 0.26 : 0.74;
    g.fillStyle(C.tyre, 1);
    [0.2, 0.14, 0.08].forEach((back) => g.fillRect(p.x(wheel - back), p.y(0.87), L.art.w * 0.05, L.art.h * 0.05));
  },
  suspension(g, L, art) {
    drawCar(g, L.art);
    // shake marks over and behind the car: more of them the rougher the ride
    const s = at(L.art);
    g.lineStyle(2, C.white, 0.8);
    for (let i = 0; i < Math.round(art.shake * 6); i += 1) {
      const x = 0.12 + (i % 3) * 0.28;
      const y = i < 3 ? 0.14 : 0.04;
      g.strokePoints([[x, y + 0.08], [x + 0.05, y], [x + 0.1, y + 0.08], [x + 0.15, y]].map(([fx, fy]) => ({ x: s.x(fx), y: s.y(fy) })));
    }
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
    const p0 = at(L.art);
    // the rock in the road, and the car: apart before the test, nose folded after
    const crashed = art.jolt !== null;
    drawCar(g, { x: L.art.x, y: L.art.y, w: L.art.w * (crashed ? 0.86 - art.squash * 0.14 : 0.74), h: L.art.h });
    const edge = crashed ? 0.92 * (0.86 - art.squash * 0.14) : 0.82;
    g.fillStyle(C.steel, 1).fillTriangle(p0.x(edge - 0.02), p0.y(0.86), p0.x(edge + 0.08), p0.y(0.36), p0.x(Math.min(1, edge + 0.18)), p0.y(0.86));
    if (!crashed) return;
    // crumpled metal where the nose met the rock
    g.lineStyle(3, C.tyre, 1).strokePoints([0.5, 0.56, 0.62, 0.68, 0.74]
      .map((f, i) => ({ x: p0.x(edge - (i % 2 ? 0.01 : 0.05)), y: p0.y(f) })));
    // the jolt: a burst that grows with how suddenly the car stops
    const j = at(L.picL);
    const size = Math.min(L.picL.w, L.picL.h * 0.8) * (0.12 + art.jolt * 0.36);
    g.fillStyle(C.burst, 1).fillPoints(Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      const reach = i % 2 ? size * 0.45 : size;
      return { x: j.x(0.5) + Math.cos(a) * reach, y: j.y(0.4) + Math.sin(a) * reach };
    }), true);
    // the cabin from the front: a roof, a floor, and a side pushed in toward the dummy
    const p = at(L.picR);
    const h = L.picR.h * 0.8;
    const y = (f) => L.picR.y + h * f;
    const push = art.bend * 0.45;
    g.lineStyle(5, C.glass, 1).strokePoints([[0.1, 0.95], [0.1, 0.05], [0.9, 0.05], [0.9 - push, 0.52], [0.9, 0.95], [0.1, 0.95]]
      .map(([fx, fy]) => ({ x: p.x(fx), y: y(fy) })));
    // the dummy: round head, body in a seat, a belt across it, legs forward
    g.fillStyle(C.pencil, 1).fillRect(p.x(0.17), y(0.3), L.picR.w * 0.07, h * 0.6);
    g.fillStyle(C.sand, 1).fillCircle(p.x(0.33), y(0.3), h * 0.13);
    g.fillRect(p.x(0.26), y(0.46), L.picR.w * 0.14, h * 0.32);
    g.fillRect(p.x(0.26), y(0.72), L.picR.w * 0.26, h * 0.13);
    g.lineStyle(3, C.tyre, 1).lineBetween(p.x(0.27), y(0.47), p.x(0.39), y(0.74));
    g.fillStyle(C.tyre, 1).fillCircle(p.x(0.33), y(0.3), h * 0.04);
  },
  battery(g, L, art) {
    // right of the charger and above the labels, so the wire shows against the dark
    const p = at(L.art);
    drawCar(g, { x: p.x(0.24), y: L.art.y, w: L.art.w * 0.76, h: L.art.h * 0.84 });
    // one box per cell in the row, under the floor: the 800 pack has twice as many
    const left = p.x(0.34);
    const w = (L.art.w * 0.56) / 8;
    for (let i = 0; i < art.cells; i += 1) {
      g.fillStyle(C.water, 1).fillRect(left + i * w + 1, p.y(0.45), w - 2, L.art.h * 0.12);
      g.fillStyle(C.white, 1).fillRect(left + i * w + w * 0.3, p.y(0.42), w * 0.4, L.art.h * 0.03);
    }
    // the charger, and the wire from it to the pack
    g.fillStyle(C.steel, 1).fillRect(p.x(0), p.y(0.22), L.art.w * 0.1, L.art.h * 0.58);
    g.fillStyle(C.tyre, 1).fillRect(p.x(0.02), p.y(0.28), L.art.w * 0.06, L.art.h * 0.14);
    const hot = art.heat !== null && art.heat > 0.5;
    const color = art.heat === null ? C.pencil : hot ? C.hot : C.burst;
    g.lineStyle(hot ? 7 : 5, color, 1).strokePoints([{ x: p.x(0.1), y: p.y(0.54) }, { x: left, y: p.y(0.54) }]);
    // heat rising off the wire: more heat, more squiggles
    g.lineStyle(2, color, 1);
    for (let i = 0; i < Math.round((art.heat || 0) * 4); i += 1) {
      const x = 0.11 + i * 0.05;
      g.strokePoints([[x, 0.46], [x + 0.025, 0.39], [x, 0.32], [x + 0.025, 0.25]].map(([fx, fy]) => ({ x: p.x(fx), y: p.y(fy) })));
    }
  },
  frame(g, L, art) {
    // the drawing: thin pencil lines on paper
    const d = at(L.frameDraw);
    g.fillStyle(C.paper, 1).fillRect(L.frameDraw.x, L.frameDraw.y, L.frameDraw.w, L.frameDraw.h);
    g.lineStyle(2, C.pencil, 1);
    g.strokePoints([[0.08, 0.72], [0.2, 0.42], [0.4, 0.14], [0.68, 0.22], [0.92, 0.72], [0.08, 0.72]]
      .map(([x, y]) => ({ x: d.x(x), y: d.y(y) })));
    [[0.2, 0.42, 0.45, 0.72], [0.45, 0.72, 0.4, 0.14], [0.45, 0.72, 0.68, 0.22]]
      .forEach(([a, b, c, e]) => g.lineBetween(d.x(a), d.y(b), d.x(c), d.y(e)));
    [0.24, 0.76].forEach((f) => g.strokeCircle(d.x(f), d.y(0.8), L.frameDraw.h * 0.14));
    // the real one: thick straight tubes, bolted at the corners
    const s = at(L.frameSteel);
    const corners = [[0.08, 0.7], [0.08, 0.45], [0.3, 0.45], [0.36, 0.12], [0.7, 0.12], [0.76, 0.45], [0.92, 0.45], [0.92, 0.7]]
      .map(([x, y]) => ({ x: s.x(x), y: s.y(y) }));
    g.lineStyle(6, C.steel, 1).strokePoints([...corners, corners[0]]);
    g.lineBetween(s.x(0.3), s.y(0.45), s.x(0.76), s.y(0.45));
    g.lineBetween(s.x(0.52), s.y(0.12), s.x(0.52), s.y(0.7));
    g.fillStyle(C.burst, 1);
    corners.forEach((c) => g.fillCircle(c.x, c.y, 3));
    [0.24, 0.76].forEach((f) => g.fillStyle(C.tyre, 1).fillCircle(s.x(f), s.y(0.8), L.frameSteel.h * 0.16));
    if (art.built) g.lineStyle(3, C.built, 1).strokeRect(L.frameSteel.x, L.frameSteel.y, L.frameSteel.w, L.frameSteel.h);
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
