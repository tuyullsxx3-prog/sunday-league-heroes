const test = require('node:test');
const assert = require('node:assert/strict');
const { nearestTo, chooseControlled, keeperTarget, supportPosition } = require('../../game/src/rules/ai.js');

const PITCH = { left: 80, right: 1200, top: 100, bottom: 640 };
const ball = { x: 600, y: 370 };
const players = [
  { x: 300, y: 370, role: 'outfield', name: 'No. 10' },
  { x: 550, y: 300, role: 'outfield', name: 'No. 7' },
  { x: 200, y: 500, role: 'outfield', name: 'No. 8' },
  { x: 100, y: 370, role: 'keeper', name: 'Keeper' },
];

test('the presser is the player nearest the ball', () => {
  assert.equal(nearestTo(players, ball).name, 'No. 7');
});

test('control switching picks the nearest outfield player, never the goalkeeper', () => {
  const nearKeeper = { x: 120, y: 370 };
  assert.equal(chooseControlled(players, nearKeeper).role, 'outfield');
  assert.notEqual(chooseControlled(players, nearKeeper).name, 'Keeper');
  assert.equal(chooseControlled(players, ball).name, 'No. 7');
});

test('nearest and control switching also work on player wrappers with a sprite', () => {
  const wrapped = players.map((p) => ({ ...p, sprite: { x: p.x, y: p.y } }));
  assert.equal(nearestTo(wrapped, ball).name, 'No. 7');
  assert.equal(chooseControlled(wrapped, ball).name, 'No. 7');
});

test('the keeper never leaves the box', () => {
  const keeper = { x: 100, y: 370, role: 'keeper' };
  // Ball far up the pitch: keeper shuffles but stays on the line.
  const t1 = keeperTarget(keeper, { x: 900, y: 150 }, PITCH, 'left');
  assert.ok(t1.x >= PITCH.left && t1.x <= PITCH.left + 50);
  assert.ok(t1.y >= 200 && t1.y <= 540);
  // Ball right at the goal mouth.
  const t2 = keeperTarget(keeper, { x: 200, y: 400 }, PITCH, 'left');
  assert.ok(t2.x >= PITCH.left && t2.x <= PITCH.left + 50);
});

test('a supporting teammate drops between the ball and the goal', () => {
  const pos = supportPosition({ x: 300, y: 370 }, ball, 80, PITCH);
  // Between ball (600) and own goal (80): x well below 600.
  assert.ok(pos.x < ball.x && pos.x > PITCH.left);
  assert.ok(pos.y >= PITCH.top && pos.y <= PITCH.bottom);
});
