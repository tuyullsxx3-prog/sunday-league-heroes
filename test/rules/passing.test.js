const test = require('node:test');
const assert = require('node:assert/strict');
const { choosePassTarget, passVelocity, isIntercepted } = require('../../game/src/rules/passing.js');

const carrier = { x: 300, y: 370, team: 'home' };
const mates = [
  { x: 500, y: 370, team: 'home', name: 'No. 7' },
  { x: 320, y: 200, team: 'home', name: 'No. 8' },
  { x: 200, y: 500, team: 'home', name: 'No. 9' },
];

test('pass goes to the best-placed teammate in the aim direction', () => {
  const target = choosePassTarget(carrier, mates, { x: 1, y: 0 });
  assert.equal(target.name, 'No. 7');
  const up = choosePassTarget(carrier, mates, { x: 0, y: -1 });
  assert.equal(up.name, 'No. 8');
});

test('pass velocity points at the target at the given speed', () => {
  const v = passVelocity({ x: 300, y: 370 }, { x: 500, y: 370 }, 430);
  assert.equal(Math.round(v.x), 430);
  assert.equal(Math.round(v.y), 0);
});

test('a pass to a marked teammate can be intercepted', () => {
  const from = { x: 300, y: 370 };
  const to = { x: 500, y: 370 };
  const marker = { x: 400, y: 370 };
  assert.equal(isIntercepted(from, to, [marker]), true);
  const far = { x: 400, y: 200 };
  assert.equal(isIntercepted(from, to, [far]), false);
  assert.equal(isIntercepted(from, to, []), false);
});

test('a pass target is always inside the pitch', () => {
  const pitch = { left: 80, right: 1200, top: 100, bottom: 640 };
  const target = choosePassTarget(carrier, mates, { x: 1, y: 0 }, pitch);
  assert.ok(target.x >= pitch.left && target.x <= pitch.right);
  assert.ok(target.y >= pitch.top && target.y <= pitch.bottom);
});

test('when every teammate is behind, the pass falls back to the nearest one', () => {
  const behind = [
    { x: 200, y: 370, team: 'home', name: 'No. 7' },
    { x: 250, y: 200, team: 'home', name: 'No. 8' },
  ];
  const target = choosePassTarget(carrier, behind, { x: 1, y: 0 });
  assert.equal(target.name, 'No. 7');
});
