const test = require('node:test');
const assert = require('node:assert/strict');
const { createStamina, updateStamina, speedFactor, shotFactor, passFactor, isTired } = require('../../game/src/rules/stamina.js');

const CFG = { MAX: 100, SPRINT_DRAIN: 22, RECOVER: 12, TIRED_BELOW: 25 };

test('sprinting drains stamina', () => {
  const s = createStamina(CFG);
  updateStamina(s, 1, { sprinting: true, moving: true }, CFG);
  assert.ok(s.value < 100);
  assert.equal(s.value, 100 - 22);
});

test('jogging and standing restore stamina, never above max', () => {
  const s = createStamina(CFG);
  s.value = 50;
  updateStamina(s, 1, { sprinting: false, moving: true }, CFG);
  assert.equal(s.value, 50 + 12);
  s.value = 99;
  updateStamina(s, 1, { sprinting: false, moving: false }, CFG);
  assert.equal(s.value, 100);
});

test('stamina never goes below zero', () => {
  const s = createStamina(CFG);
  s.value = 5;
  updateStamina(s, 5, { sprinting: true, moving: true }, CFG);
  assert.equal(s.value, 0);
});

test('a tired player runs slower and shoots weaker', () => {
  const fresh = createStamina(CFG);
  const tired = createStamina(CFG);
  tired.value = 0;
  assert.equal(isTired(fresh), false);
  assert.equal(isTired(tired), true);
  assert.ok(speedFactor(tired) < speedFactor(fresh));
  assert.ok(shotFactor(tired) < shotFactor(fresh));
  assert.ok(speedFactor(tired) >= 0.6);
  assert.ok(shotFactor(tired) >= 0.65);
});

test('stamina never blocks a pass: pass factor stays usable at zero stamina', () => {
  const tired = createStamina(CFG);
  tired.value = 0;
  assert.ok(passFactor(tired) >= 0.8);
});
