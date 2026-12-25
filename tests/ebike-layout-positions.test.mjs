/**
 * The e-bike panels take every position from their layout JSON (CLAUDE.md,
 * "Layout system rule"; card #115 art review). This reads the two scene files
 * and fails on a number typed into a placement: added to a rect's x/y/w/h (or
 * to anything derived from one), or passed straight to a drawing helper.
 * The vector stand-in shapes are the drawing itself and are exempt by name.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as acorn from 'acorn';

const SCENES = ['EbikeBenchScene', 'BatteryPackScene'];

// Methods that only draw a shape (bevels, icons, the fallback bike, leads, gauge blocks).
const SHAPES = new Set([
  '_box', '_drawFocus', '_hudIcon', '_drawFallbackBike', '_drawLead', '_gauge', '_cellImg', '_drawFx',
  '_drawSocket', '_drawTurnArrow', '_drawTagPointer',
  'debugControls', 'debugResultRects', 'debugTextRects',
]);

// helper name -> which of its arguments are positions or sizes
const PLACERS = {
  _text: [0, 1], _fit: [0, 1, 2, 3], _button: [1, 2, 3, 4], _hit: [1, 2, 3, 4],
  _bar: [0, 1, 2, 3], _lcd: [0, 1, 2, 3], _chip: [0, 1],
};

const GEOMETRY = new Set(['x', 'y', 'w', 'h', 'width', 'height']);
// 0, halves and doubles, and the 1px of an outline or an array index are arithmetic, not placement.
const PLAIN = new Set([0, 0.5, 1, 2]);

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const v of Object.values(node)) {
    if (Array.isArray(v)) v.forEach((c) => walk(c, visit));
    else if (v && typeof v.type === 'string') walk(v, visit);
  }
}

/** Numbers that take part in the value of an expression (not in a condition, index or string). */
function typedNumbers(node) {
  if (!node) return [];
  if (node.type === 'Literal') return typeof node.value === 'number' && !PLAIN.has(node.value) ? [node.value] : [];
  if (node.type === 'BinaryExpression') return [...typedNumbers(node.left), ...typedNumbers(node.right)];
  if (node.type === 'UnaryExpression') return typedNumbers(node.argument);
  if (node.type === 'LogicalExpression') return [...typedNumbers(node.left), ...typedNumbers(node.right)];
  if (node.type === 'ConditionalExpression') return [...typedNumbers(node.consequent), ...typedNumbers(node.alternate)];
  return [];
}

function offences(source) {
  const found = [];
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  walk(ast, (method) => {
    if (method.type !== 'MethodDefinition' || SHAPES.has(method.key.name)) return;
    // A helper's own x/y/w/h arguments are a position too (_button's `x + 8`).
    const placed = new Set(method.value.params.map((q) => (q.left || q).name).filter((n) => GEOMETRY.has(n)));
    const isPlaced = (node) => {
      let hit = false;
      walk(node, (n) => {
        if (n.type === 'MemberExpression' && !n.computed && GEOMETRY.has(n.property.name)) hit = true;
        if (n.type === 'Identifier' && placed.has(n.name)) hit = true;
      });
      return hit;
    };
    const report = (node) => found.push(`${method.key.name} line ${node.loc.start.line}: ${source.slice(node.start, node.end).split('\n')[0]}`);
    walk(method, (n) => {
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && /BinaryExpression|MemberExpression/.test(n.init.type) && isPlaced(n.init)) {
        placed.add(n.id.name);
      }
      if (n.type === 'BinaryExpression' && (n.operator === '+' || n.operator === '-')) {
        if ((isPlaced(n.left) && typedNumbers(n.right).length) || (isPlaced(n.right) && typedNumbers(n.left).length)) report(n);
      }
      if (n.type === 'AssignmentExpression' && (n.operator === '+=' || n.operator === '-=') && isPlaced(n.left) && typedNumbers(n.right).length) report(n);
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression') {
        const args = PLACERS[n.callee.property.name] || [];
        if (args.some((i) => typedNumbers(n.arguments[i]).length)) report(n);
      }
    });
  });
  return found;
}

for (const name of SCENES) {
  test(`${name} types no position of its own`, () => {
    const source = fs.readFileSync(`src/renderer/game/scenes/${name}.js`, 'utf8');
    assert.deepEqual(offences(source), []);
  });
}

test('the check sees a typed offset', () => {
  const bad = 'class A { m() { const r = this.layout.a; let y = r.y + 24; y += 18; this._text(40, y, "t"); } }';
  assert.equal(offences(bad).length, 3);
});

test('the check sees an offset typed onto a helper argument', () => {
  const bad = 'class A { _button(x, y, w) { const tx = x + 8; const ty = y - 6; return [tx, ty, w - 12]; } }';
  assert.equal(offences(bad).length, 3);
});

test('both shapes of each panel carry every offset the scene reads', () => {
  for (const file of ['ebike-bench', 'battery-pack']) {
    const data = JSON.parse(fs.readFileSync(`public/layouts/${file}.layout.json`, 'utf8'));
    for (const [key, port] of Object.entries(data.portrait.objects)) {
      // The portrait block replaces an object whole: a field left out reads as undefined on a phone.
      const missing = Object.keys(data.objects[key] || {}).filter((f) => !(f in port));
      assert.deepEqual(missing, [], `${file}.portrait.${key}`);
    }
  }
});
