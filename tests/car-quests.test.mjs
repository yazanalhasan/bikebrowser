/**
 * The car scenes played in node (board #474), and the one layout they share.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { play } from './helpers/carPlay.mjs';

const { CAR_SCENES } = await import('../src/renderer/game/systems/carQuests/index.js');
const { createSession, view, act } = await import('../src/renderer/game/systems/carQuests/flow.js');
const car = await import('../src/renderer/game/systems/carModel.js');
const { sliderPress } = await import('../src/renderer/game/systems/carQuests/sliderParts.js');

const scene = (id) => CAR_SCENES.find((d) => d.id === id);

test('cooling: lines one at a time, a wrong guess, three tests, name, camel', () => {
  const game = play(scene('cooling'));
  assert.equal(game.view().lineId, 'car.q1.offer');
  assert.deepEqual(game.view().choices, [], 'no buttons while a line waits');
  assert.equal(game.drain().choices.length, 3);
  assert.deepEqual(game.heard, ['car.q1.offer', 'car.q1.safety', 'car.q1.jamilla']);
  assert.equal(game.view().readout.value, '?', 'no answer before the guess');

  game.choose('true');
  assert.equal(game.view().lineId, 'car.q1.a');
  assert.equal(game.test().session.state.carBuild.quests.cooling.setting, null, 'too hot saves nothing');
  assert.equal(game.view().lineId, 'car.q1.low');
  game.slide('cooling', 95).test();
  assert.equal(game.view().lineId, 'car.q1.high');
  game.slide('cooling', 58).test();
  assert.equal(game.view().lineId, 'car.q1.good');
  game.choose('wrong');
  assert.ok(game.heard.includes('car.q1.real'));
  assert.equal(car.isCarQuestDone(game.session.state, 'cooling'), false);
  game.choose('right').drain();
  assert.equal(car.isCarQuestDone(game.session.state, 'cooling'), true);
  assert.deepEqual(game.heard.slice(-3), ['car.q1.parallel', 'car.q1.hump', 'car.q1.close']);
  assert.ok(game.view().done);
  assert.deepEqual(game.view().sliders.map((s) => s.key), ['camel']);
});

test('coming back: the short line, then carry on where it stopped', () => {
  const first = play(scene('cooling'));
  first.choose('false');
  const back = createSession(scene('cooling'), first.session.state);
  assert.equal(view(back).lineId, 'car.q1.again');
  act(back, { type: 'next' });
  assert.equal(view(back).test, 'Test');
});

test('braking: three answers, both ends lock, the middle stops short', () => {
  const game = play(scene('braking'));
  game.choose('same');
  assert.equal(game.view().lineId, 'car.q2.c');
  assert.equal(game.drain().readout.value, '?', 'no distance before the first test');
  game.test();
  assert.equal(game.view().lineId, 'car.q2.rear');
  assert.equal(game.view().art.skid, 'rear');
  game.slide('braking', 0).test();
  assert.equal(game.view().lineId, 'car.q2.front');
  game.slide('braking', 40).test();
  assert.equal(game.view().lineId, 'car.q2.good');
  assert.equal(game.view().art.skid, null);
  game.choose('right').drain();
  assert.equal(car.isCarQuestDone(game.session.state, 'braking'), true);
  assert.deepEqual(game.heard.slice(-3), ['car.q2.real', 'car.q2.parallel', 'car.q2.close']);
});

test('suspension: the bumps then the bend, one picture at a time', () => {
  const game = play(scene('suspension'));
  game.choose('no');
  assert.equal(game.drain().readout.title, 'Ride: watch the water cup');
  assert.equal(game.view().art.tire, null);
  game.test();
  assert.equal(game.view().lineId, 'car.q3.soft');
  assert.equal(game.view().art.tire, null, 'the cup stays up while he talks about the cup');
  assert.equal(game.drain().readout.title, 'Grip: watch the tire');
  assert.equal(game.view().art.cup, null);
  game.test();
  assert.equal(game.view().lineId, 'car.q3.softturn');
  game.slide('suspension', 100).test();
  assert.equal(game.view().lineId, 'car.q3.stiff', 'too stiff sends the car back to the bumps');
  game.slide('suspension', 45).test();
  assert.equal(game.view().lineId, 'car.q3.good');
  assert.equal(car.getQuestRecord(game.session.state, 'suspension').setting, null, 'the bend is still to come');
  game.test();
  assert.equal(car.getQuestRecord(game.session.state, 'suspension').setting, 45);
  game.choose('right').drain();
  assert.equal(car.isCarQuestDone(game.session.state, 'suspension'), true);
});

test('the dream frame: a choice, and only the buildable one is kept', () => {
  const game = play(scene('dream'));
  assert.equal(game.drain().checklist.filter((t) => t.on).length, 4);
  assert.deepEqual(game.heard, ['car.dream.offer', 'car.dream.jamilla', 'car.dream.tools', 'car.dream.failure']);
  game.choose('ideal').drain();
  game.choose('wait').drain();
  assert.equal(car.getCarState(game.session.state).frame, null);
  game.choose('buildable').drain();
  assert.equal(car.getCarState(game.session.state).frame, 'buildable');
  assert.ok(game.view().done);
});

test('body: two controls, a line for each way it fails, soft front and strong cabin passes', () => {
  const game = play(scene('stiffness'));
  game.choose('all');
  assert.deepEqual(game.drain().sliders.map((s) => s.key), ['crumple', 'cabin']);
  assert.equal(game.view().art.jolt, null);
  const crash = (crumple, cabin) => game.slide('crumple', crumple).slide('cabin', cabin).test().view().text;
  assert.match(crash(95, 15), /Worst one/);
  assert.equal(game.view().lineId, 'car.q4.backward');
  crash(95, 75);
  assert.equal(game.view().lineId, 'car.q4.allstiff');
  crash(30, 15);
  assert.equal(game.view().lineId, 'car.q4.allsoft');
  assert.match(crash(5, 75), /squashed flat/);
  assert.match(crash(40, 100), /very heavy/);
  assert.equal(car.getQuestRecord(game.session.state, 'stiffness').setting, null);
  crash(40, 70);
  assert.equal(game.view().lineId, 'car.q4.good');
  game.choose('right').drain();
  assert.deepEqual(car.getQuestRecord(game.session.state, 'stiffness').setting, { crumple: 40, cabin: 70 });
});

test('voltage: both packs, cost and cells, a goal card, then either pack is kept', () => {
  for (const [goal, volts, fit] of [['village', 400, 'car.q5.g1.400'], ['long', 800, 'car.q5.g2.800'], ['village', 800, 'car.q5.g1.800'], ['long', 400, 'car.q5.g2.400']]) {
    const game = play(scene('voltage'));
    game.choose('double').drain();
    assert.ok(game.heard.includes('car.q5.safety'), 'the shock warning comes before the guess');
    game.choose('400');
    assert.equal(game.view().readout.value, '100');
    assert.equal(game.drain().choices.length, 2, 'the other pack is still to try');
    game.choose('800');
    assert.equal(game.view().readout.value, '25');
    game.drain();
    for (const id of ['car.q5.cost', 'car.q5.cells', 'car.q5.sameflow']) assert.ok(game.heard.includes(id), id);
    game.choose(goal).drain();
    game.choose(String(volts)).drain();
    assert.equal(game.heard.at(-1), fit);
    game.choose('right').drain();
    assert.equal(game.session.state.spaceship_power.volts, volts);
    assert.ok(!game.heard.includes('car.done.zuzu'), 'the other four are not done');
  }
});

test('the fifth quest named says the car is built', () => {
  const state = car.CAR_QUESTS.filter((id) => id !== 'voltage').reduce((s, id) => car.nameCar(car.testCar(car.predictCar(s, id, 'x'), id,
    { cooling: 58, braking: 40, suspension: 45, stiffness: { crumple: 40, cabin: 70 } }[id]), id, 'right'), {});
  const game = play(scene('voltage'), state);
  game.choose('quarter').choose('400').choose('800').choose('long').choose('800').choose('right').drain();
  assert.deepEqual(game.heard.slice(-4), ['car.done.zuzu', 'car.done.jamilla', 'car.done.lesson', 'car.done.note']);
});

test('body shape: too boxy, too sleek, and one that carries the bags', () => {
  const game = play(scene('aero'));
  game.test();
  assert.equal(game.drain().readout.value, '100');
  game.test();
  assert.match(game.view().text, /Too boxy/);
  game.slide('shape', 100).test();
  assert.match(game.view().text, /where do the bags go/);
  assert.equal(car.getCarState(game.session.state).shape, null);
  game.slide('shape', 55).test();
  assert.equal(car.getCarState(game.session.state).shape, 55);
  assert.ok(game.drain().done);
});

test('a slider: "-" at the left end, "+" at the right, the track between', () => {
  const r = { x: 100, w: 448, h: 48 };
  assert.deepEqual(sliderPress(r, 100), { step: -1 });
  assert.deepEqual(sliderPress(r, 147), { step: -1 });
  assert.deepEqual(sliderPress(r, 548), { step: 1 });
  assert.deepEqual(sliderPress(r, 501), { step: 1 });
  assert.deepEqual(sliderPress(r, 160), { value: 0 });
  assert.deepEqual(sliderPress(r, 172), { value: 0 });
  assert.deepEqual(sliderPress(r, 324), { value: 50 });
  assert.deepEqual(sliderPress(r, 476), { value: 100 });
});

test('"failure point" and "starting point" are explained under the line that says them', async () => {
  const text = await import('../src/renderer/game/data/carText.js');
  const lines = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.id === 'string' && typeof node.speaker === 'string') lines.push(node);
    else Object.values(node).forEach(walk);
  };
  Object.values(text).forEach(walk);
  let seen = 0;
  for (const line of lines) {
    for (const term of ['failure point', 'starting point']) {
      if (!line.text.includes(term)) continue;
      seen += 1;
      assert.match(line.explain || '', new RegExp(`^${term} means: `, 'i'), line.id);
    }
  }
  assert.equal(seen, 12);
  assert.match(text.CAMEL_TEXT.explain, /^Starting point means: /);
  const game = play(scene('cooling'));
  assert.match(game.view().text, /What's the failure point\?$/, 'the written line is unchanged');
  assert.equal(game.view().explain, 'Failure point means: what goes wrong first.');
  assert.equal(game.drain().explain, '', 'no explanation once the line is gone');
});

test('the dream frame: the drawing and the steel frame are both pictured and named', () => {
  const game = play(scene('dream'));
  assert.deepEqual(game.view().art, { kind: 'frame', built: false });
  assert.deepEqual(game.view().captions, { frameDrawName: "Zuzu's drawing", frameSteelName: 'Steel tube frame' });
  game.choose('buildable').drain();
  assert.equal(game.view().art.built, true);
});

test('electric heart: a car, a charger and a wire that shows its heat after the guess', () => {
  const game = play(scene('voltage'));
  assert.equal(game.view().art.heat, null, 'no heat on the wire before the guess');
  assert.deepEqual(game.view().captions, { chargerName: 'charger', wireName: 'wire', packName: 'battery' });
  game.choose('double').choose('400');
  assert.equal(game.view().art.heat, 1);
  game.choose('800');
  assert.equal(game.view().art.heat, 0.25);
});

test('the crash test: the car hits a rock, and the two pictures are named', () => {
  const game = play(scene('stiffness'));
  assert.deepEqual(game.view().captions, {}, 'nothing to name before the guess');
  game.choose('parts').drain();
  assert.equal(game.view().art.squash, null, 'not crashed yet');
  game.slide('crumple', 40).slide('cabin', 70).test();
  assert.equal(typeof game.view().art.squash, 'number');
  assert.deepEqual(game.view().captions, { hitName: 'the jolt', cabinName: 'dummy in cabin' });
  game.drain().sliders.length; // the line is gone; the pictures stay named
  assert.equal(game.view().captions.cabinName, 'dummy in cabin');
});

test('braking shows the weight moving forward; a rough ride shakes the car', () => {
  const braking = play(scene('braking'));
  braking.choose('same').drain();
  assert.deepEqual(braking.view().captions, {});
  braking.test();
  assert.deepEqual(braking.view().captions, { weightName: 'weight' });
  assert.ok(braking.view().art.dip >= 0.08, 'the nose dips enough to see');

  const ride = play(scene('suspension'));
  ride.choose('no').drain();
  const soft = ride.view().art.shake;
  ride.slide('suspension', 100);
  assert.ok(ride.view().art.shake > soft && ride.view().art.shake > 0.5);
});

test('cooling: one task at a time, the camel comes when the engine is finished', () => {
  const game = play(scene('cooling'));
  game.choose('false').drain();
  assert.equal(game.view().camel, null);
  assert.deepEqual(game.view().sliders.map((s) => s.key), ['cooling']);
  game.slide('cooling', 58).test().drain();
  assert.equal(game.view().camel, null, 'not while the engine still needs a name');
  game.choose('right');
  assert.ok(game.view().camel, 'she talks about the camel with it on screen');
  game.drain();
  assert.deepEqual(game.view().sliders.map((s) => s.key), ['camel']);
});

test('every screen shape has a close button, clear of the title row and pictures', () => {
  const layout = JSON.parse(readFileSync('public/layouts/car-quest.layout.json', 'utf8'));
  for (const extra of [{}, layout.portrait.objects, layout.landscapeCompact.objects]) {
    const objects = { ...layout.objects, ...extra };
    const c = objects.close;
    assert.ok(c && c.h >= 46 - 2 && c.w >= 56, 'no close button to tap');
    for (const name of ['title', 'note', 'art', 'readBox', 'tool0', 'tool1', 'tool2', 'tool3', 'tool4']) {
      const r = objects[name];
      assert.ok(c.x >= r.x + r.w || r.x >= c.x + c.w || c.y >= r.y + r.h || r.y >= c.y + c.h, `close covers ${name}`);
    }
  }
});

test('the made-up numbers say what they are out of', async () => {
  const { AERO_TEXT, VOLTAGE_TEXT } = await import('../src/renderer/game/data/carText.js');
  assert.equal(AERO_TEXT.gaugeTitle, 'Air drag, out of 100');
  assert.equal(VOLTAGE_TEXT.heatTitle, 'Wire heat, out of 100');
  assert.equal(VOLTAGE_TEXT.priceTitle, 'Price (400 pack is 100)');
});

test('the header note is plain words', async () => {
  const { CAR_UI } = await import('../src/renderer/game/data/carText.js');
  assert.equal(CAR_UI.note, 'The numbers are pretend.');
});

test('the preview goes through every scene in the written order', () => {
  assert.deepEqual(CAR_SCENES.map((d) => d.id), ['cooling', 'braking', 'suspension', 'dream', 'stiffness', 'voltage', 'aero']);
});

test('a control that is not on screen does nothing', () => {
  const game = createSession(scene('cooling'), {});
  for (const action of [{ type: 'choose', id: 'false' }, { type: 'test' }, { type: 'slide', key: 'cooling', value: 90 }]) {
    act(game, action);
  }
  assert.deepEqual(game.state, {});
  assert.equal(game.ui.values.cooling, 10);
});

test('the layout has every box, inside the design, with fingers room', () => {
  const layout = JSON.parse(readFileSync('public/layouts/car-quest.layout.json', 'utf8'));
  const source = readFileSync('src/renderer/game/scenes/CarQuestScene.js', 'utf8');
  for (const [name, block] of [['landscape', layout], ['portrait', { ...layout.portrait, objects: { ...layout.objects, ...layout.portrait.objects } }]]) {
    for (const [key, r] of Object.entries(block.objects)) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= block.designWidth && r.y + r.h <= block.designHeight, `${name} ${key} is off the screen`);
    }
    // a 390 px phone draws the 400 wide design at 0.975
    for (const key of ['choiceA', 'choiceB', 'choiceC', 'next', 'testButton', 'slider', 'slider2', 'camelSlider']) {
      assert.ok(block.objects[key].h >= (name === 'portrait' ? 46 : 44), `${name} ${key} is too small to tap`);
    }
  }
  for (const [, key] of source.matchAll(/\bL\.(\w+)|this\.layout\.(\w+)/g)) if (key) assert.ok(layout.objects[key], key);
});

test('a phone held sideways gets its own layout, with 44 px targets on screen', () => {
  const layout = JSON.parse(readFileSync('public/layouts/car-quest.layout.json', 'utf8'));
  const block = layout.landscapeCompact;
  assert.ok(block, 'no sideways-phone layout');
  const objects = { ...layout.objects, ...block.objects };
  for (const [key, r] of Object.entries(objects)) {
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= block.designWidth && r.y + r.h <= block.designHeight, `${key} is off the screen`);
  }
  for (const [width, height] of [[844, 390], [667, 375]]) {
    const zoom = Math.min(width / block.designWidth, height / block.designHeight);
    for (const key of ['choiceA', 'choiceB', 'choiceC', 'next', 'testButton', 'slider', 'slider2', 'camelSlider']) {
      assert.ok(objects[key].h * zoom >= 44, `${key} is ${(objects[key].h * zoom).toFixed(1)} px at ${width}x${height}`);
    }
  }
});

test('the preview keeps its own save: no car scene or page touches the player save', () => {
  for (const file of ['scenes/CarQuestScene.js', 'systems/carQuests/flow.js']) {
    assert.doesNotMatch(readFileSync(`src/renderer/game/${file}`, 'utf8'), /saveSystem/, file);
  }
  const page = readFileSync('src/renderer/pages/CarPreviewPage.jsx', 'utf8');
  assert.doesNotMatch(page, /saveSystem|bikebrowser_game_save/);
  assert.match(page, /bikebrowser_car_preview_save/);
});
