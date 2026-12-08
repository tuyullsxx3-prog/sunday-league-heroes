const test = require('node:test');
const assert = require('node:assert/strict');
const { createRng } = require('../../game/src/random.js');

test('same seed gives the same sequence', () => {
  const a = createRng(1);
  const b = createRng(1);
  const seqA = [a.next(), a.next(), a.next(), a.next(), a.next()];
  const seqB = [b.next(), b.next(), b.next(), b.next(), b.next()];
  assert.deepEqual(seqA, seqB);
});

test('values stay inside [0, 1)', () => {
  const rng = createRng(7);
  for (let i = 0; i < 1000; i += 1) {
    const v = rng.next();
    assert.ok(v >= 0 && v < 1, `out of range: ${v}`);
  }
});

test('different seeds give different sequences', () => {
  const a = createRng(1);
  const b = createRng(2);
  assert.notEqual(a.next(), b.next());
});

test('range and int stay inside their bounds', () => {
  const rng = createRng(3);
  for (let i = 0; i < 200; i += 1) {
    const r = rng.range(-5, 5);
    assert.ok(r >= -5 && r < 5);
    const n = rng.int(0, 4);
    assert.ok(Number.isInteger(n) && n >= 0 && n <= 4);
  }
});

test('pick returns a member of the array', () => {
  const rng = createRng(9);
  const arr = ['a', 'b', 'c'];
  for (let i = 0; i < 50; i += 1) assert.ok(arr.includes(rng.pick(arr)));
});
