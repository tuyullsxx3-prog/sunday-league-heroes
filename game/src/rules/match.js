// Sunday League Heroes — the match itself: score, clock, periods, kickoff,
// goal detection, full time, extra time, result. Plain module, no Phaser
// import, so the Node test runner can run it as-is.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createMatch(cfg) {
  return {
    home: 0,
    away: 0,
    clock: cfg.MATCH_SECONDS,
    period: 'play', // 'play' | 'extra' | 'done'
    status: 'play', // 'play' | 'goal' | 'done'
    kickoffTeam: 'home',
    scorer: null,
    goldenGoal: false,
    possession: { home: 0, away: 0 },
    stats: {
      home: { shots: 0, onTarget: 0, passes: 0, goals: 0 },
      away: { shots: 0, onTarget: 0, passes: 0, goals: 0 },
    },
  };
}

// dt in seconds. opts: { ballDead, possession }.
// The clock waits at 0:00 while the ball is still travelling, so a shot
// already in flight can still count; it only ends the period once the ball
// is dead.
function stepMatch(m, dt, opts) {
  if (m.status === 'done') return;
  const o = opts || {};
  if (o.possession === 'home') m.possession.home += dt;
  else if (o.possession === 'away') m.possession.away += dt;
  // The clock keeps running through a goal celebration; the period only
  // ends once play resumes (resetKickoff) or the ball is dead in open play.
  m.clock -= dt;
  if (m.clock < 0) m.clock = 0;
  if (m.status !== 'play') return;
  if (m.clock > 0) return;
  if (!o.ballDead) return;
  endPeriod(m);
}

function endPeriod(m) {
  if (m.period === 'play' && m.home === m.away) {
    m.period = 'extra';
    m.clock = 60;
    m.kickoffTeam = 'away';
    return;
  }
  m.period = 'done';
  m.status = 'done';
}

function registerGoal(m, team, scorerName) {
  if (m.status === 'done') return false;
  if (team === 'home') { m.home += 1; m.stats.home.goals += 1; }
  else { m.away += 1; m.stats.away.goals += 1; }
  m.scorer = { team, name: scorerName };
  m.kickoffTeam = team === 'home' ? 'away' : 'home';
  m.goldenGoal = m.period === 'extra';
  m.status = 'goal';
  return true;
}

function resetKickoff(m) {
  if (m.goldenGoal) {
    m.period = 'done';
    m.status = 'done';
    return;
  }
  m.scorer = null;
  m.status = 'play';
  // Time ran out during the celebration: the period ends now.
  if (m.clock <= 0) endPeriod(m);
}

// The ball fully crossing the goal line between the posts counts; a post
// hit or a crossing outside the posts does not. Returns 'home' when the
// home side scored (ball in the right goal), 'away' for the left, else null.
function checkGoal(ball, pitch, goalHalf) {
  const cy = (pitch.top + pitch.bottom) / 2;
  if (ball.y <= cy - goalHalf || ball.y >= cy + goalHalf) return null;
  if (ball.x - ball.r >= pitch.right) return 'home';
  if (ball.x + ball.r <= pitch.left) return 'away';
  return null;
}

function isFullTime(m) {
  return m.status === 'done';
}

function periodLabel(m) {
  if (m.period === 'extra') return 'GOLDEN GOAL';
  if (m.period === 'done') return 'FULL TIME';
  return '1ST HALF';
}

SLH.match = { createMatch, stepMatch, registerGoal, resetKickoff, checkGoal, isFullTime, periodLabel };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.match;
