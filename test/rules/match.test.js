const test = require('node:test');
const assert = require('node:assert/strict');
const { createMatch, stepMatch, registerGoal, resetKickoff, checkGoal, isFullTime } = require('../../game/src/rules/match.js');

const CFG = { MATCH_SECONDS: 120, EXTRA_SECONDS: 60 };
const PITCH = { left: 80, right: 1200, top: 100, bottom: 640 };
const GOAL_HALF = 70;
const BALL_R = 8;

test('clock counts down from 2:00 and ends the match at 0:00 when not tied', () => {
  const m = createMatch(CFG);
  assert.equal(m.clock, 120);
  stepMatch(m, 30, { ballDead: true });
  registerGoal(m, 'home', 'No. 10');
  resetKickoff(m);
  assert.equal(m.clock, 90);
  assert.equal(m.status, 'play');
  stepMatch(m, 90, { ballDead: true });
  assert.equal(m.clock, 0);
  assert.equal(isFullTime(m), true);
});

test('a tie at full time starts golden-goal extra time, and the next goal ends it', () => {
  const m = createMatch(CFG);
  stepMatch(m, 120, { ballDead: true });
  assert.equal(m.period, 'extra');
  assert.equal(m.clock, 60);
  assert.equal(isFullTime(m), false);
  registerGoal(m, 'home', 'No. 10');
  resetKickoff(m);
  assert.equal(isFullTime(m), true);
  assert.equal(m.home, 1);
});

test('a draw after extra time ends the match as a draw', () => {
  const m = createMatch(CFG);
  stepMatch(m, 120, { ballDead: true });
  stepMatch(m, 60, { ballDead: true });
  assert.equal(isFullTime(m), true);
  assert.equal(m.home, 0);
  assert.equal(m.away, 0);
});

test('goal detection: ball fully across the line between the posts counts', () => {
  assert.equal(checkGoal({ x: 1200 + BALL_R + 1, y: 370, r: BALL_R, vx: 100 }, PITCH, GOAL_HALF), 'home');
  assert.equal(checkGoal({ x: 80 - BALL_R - 1, y: 370, r: BALL_R, vx: -100 }, PITCH, GOAL_HALF), 'away');
});

test('goal detection: hitting a post or crossing outside the posts does not count', () => {
  // Ball crosses the line above the mouth (outside the posts).
  assert.equal(checkGoal({ x: 1200 + BALL_R + 1, y: 200, r: BALL_R, vx: 100 }, PITCH, GOAL_HALF), null);
  // Ball centre past the line but not fully across yet.
  assert.equal(checkGoal({ x: 1200 + 2, y: 370, r: BALL_R, vx: 100 }, PITCH, GOAL_HALF), null);
  // Ball sitting on the line, dead still.
  assert.equal(checkGoal({ x: 1200, y: 370, r: BALL_R, vx: 0 }, PITCH, GOAL_HALF), null);
});

test('kickoff reset: conceding team kicks off, score kept, clock keeps running', () => {
  const m = createMatch(CFG);
  stepMatch(m, 30, { ballDead: true });
  registerGoal(m, 'home', 'No. 10');
  assert.equal(m.home, 1);
  assert.equal(m.kickoffTeam, 'away');
  assert.equal(m.status, 'goal');
  resetKickoff(m);
  assert.equal(m.status, 'play');
  assert.equal(m.clock, 90);
  assert.equal(m.home, 1);
});

test('a goal in the last second counts', () => {
  const m = createMatch(CFG);
  stepMatch(m, 119, { ballDead: true });
  registerGoal(m, 'away', 'No. 9');
  assert.equal(m.away, 1);
  stepMatch(m, 1, { ballDead: true });
  resetKickoff(m);
  assert.equal(isFullTime(m), true);
});

test('the clock waits while the ball is still travelling at 0:00', () => {
  const m = createMatch(CFG);
  stepMatch(m, 60, { ballDead: true });
  registerGoal(m, 'home', 'No. 10');
  resetKickoff(m);
  stepMatch(m, 60, { ballDead: false });
  assert.equal(isFullTime(m), false);
  assert.equal(m.clock, 0);
  stepMatch(m, 0.5, { ballDead: true });
  assert.equal(isFullTime(m), true);
});

test('possession seconds accumulate per team', () => {
  const m = createMatch(CFG);
  stepMatch(m, 10, { ballDead: true, possession: 'home' });
  stepMatch(m, 5, { ballDead: true, possession: 'away' });
  assert.equal(m.possession.home, 10);
  assert.equal(m.possession.away, 5);
});
