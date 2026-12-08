// Sunday League Heroes — tuning in one place.
// Plain script, no imports: the browser loads it with a script tag and the
// rules modules read it through the shared SLH object. Node tests require it.
var SLH = globalThis.SLH || (globalThis.SLH = {});

SLH.config = {
  WIDTH: 1280,
  HEIGHT: 720,
  // Playing field inside the surround where the crowd stands.
  PITCH: { left: 80, right: 1200, top: 100, bottom: 640 },
  GOAL_HALF: 70,
  GOAL_DEPTH: 26,
  MATCH_SECONDS: 120,
  EXTRA_SECONDS: 60,
  SEED: 1,
  PLAYER_SPEED: 240,
  SPRINT_MULT: 1.35,
  KEEPER_SPEED: 205,
  AI_SPEED: 215,
  KICK_POWER: 560,
  PASS_SPEED: 430,
  SHOT_MAX: 700,
  BALL_DRAG: 260,
  BALL_RADIUS: 8,
  PLAYER_RADIUS: 13,
  STAMINA: { MAX: 100, SPRINT_DRAIN: 22, RECOVER: 12, TIRED_BELOW: 25 },
  HOME: { name: 'Mudlarks', short: 'MUD', shirt: 0xe53935, shorts: 0xffffff, keeper: 0xffd600 },
  AWAY: { name: 'North Pier', short: 'NPI', shirt: 0x1e88e5, shorts: 0x0d47a1, keeper: 0xffd600 },
};

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.config;
