// Sunday League Heroes — what the player sees: the painted pitch, the
// goals and nets, the crowd, and the generated textures for players and ball.
// All art is drawn by code; nothing is loaded from outside.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function makePlayerTexture(scene, key, shirt, stripe) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  // Body: a round shirt with a dark outline.
  g.fillStyle(0x1a1a1a, 1);
  g.fillCircle(24, 24, 19);
  g.fillStyle(shirt, 1);
  g.fillCircle(24, 24, 17);
  if (stripe) {
    g.fillStyle(0xffffff, 1);
    g.fillRect(17, 8, 5, 32);
    g.fillRect(26, 8, 5, 32);
  }
  // Head, skin tone, in the middle.
  g.fillStyle(0xe8b88a, 1);
  g.fillCircle(24, 24, 7);
  g.fillStyle(0x2b2b2b, 1);
  g.fillCircle(24, 24, 7);
  g.fillStyle(0xe8b88a, 1);
  g.fillCircle(24, 25, 5);
  // Direction tick: a small white nose at the top edge.
  g.fillStyle(0xffffff, 1);
  g.fillTriangle(24, 4, 20, 11, 28, 11);
  g.generateTexture(key, 48, 48);
  g.destroy();
}

function makeTextures(scene) {
  const cfg = SLH.config;
  makePlayerTexture(scene, 'player-home', cfg.HOME.shirt, true);
  makePlayerTexture(scene, 'player-away', cfg.AWAY.shirt, false);
  makePlayerTexture(scene, 'keeper', cfg.HOME.keeper, false);
  if (!scene.textures.exists('ball')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x1a1a1a, 1);
    g.fillCircle(16, 16, 13);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(16, 16, 11);
    g.fillStyle(0x1a1a1a, 1);
    g.fillCircle(16, 16, 4);
    g.fillCircle(7, 9, 3);
    g.fillCircle(25, 9, 3);
    g.fillCircle(9, 24, 3);
    g.fillCircle(23, 24, 3);
    g.generateTexture('ball', 32, 32);
    g.destroy();
  }
  if (!scene.textures.exists('dot')) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(5, 5, 4);
    g.generateTexture('dot', 10, 10);
    g.destroy();
  }
}

// Paints the whole pitch: mowing stripes, markings, goals with nets, and the
// crowd in the surround. Returns the crowd dots and the net graphics so the
// match scene can bounce the crowd and ripple a net on a goal.
function buildPitch(scene, rng) {
  const cfg = SLH.config;
  const p = cfg.PITCH;
  const cx = (p.left + p.right) / 2;
  const cy = (p.top + p.bottom) / 2;
  const g = scene.add.graphics();
  // Surround: darker green.
  g.fillStyle(0x2a6b2f, 1);
  g.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
  // Mowing stripes across the playing field.
  const stripes = 10;
  const sw = (p.right - p.left) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    g.fillStyle(i % 2 === 0 ? 0x3d9c46 : 0x35913e, 1);
    g.fillRect(p.left + i * sw, p.top, sw, p.bottom - p.top);
  }
  // Touchline border.
  g.lineStyle(3, 0xffffff, 0.9);
  g.strokeRect(p.left, p.top, p.right - p.left, p.bottom - p.top);
  // Halfway line, centre circle and spot.
  g.lineStyle(3, 0xffffff, 0.85);
  g.lineBetween(cx, p.top, cx, p.bottom);
  g.strokeCircle(cx, cy, 70);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx, cy, 4);
  // Penalty boxes, spots and corner arcs, both ends.
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? p.left : p.right;
    const dir = side === 'left' ? 1 : -1;
    g.lineStyle(3, 0xffffff, 0.85);
    g.strokeRect(Math.min(x0, x0 + dir * 130), cy - 130, 130, 260);
    g.strokeRect(Math.min(x0, x0 + dir * 55), cy - 70, 55, 140);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x0 + dir * 95, cy, 4);
    const arcX = side === 'left' ? p.left : p.right;
    const arcY = p.top;
    g.beginPath();
    g.arc(arcX, arcY, 14, side === 'left' ? 0 : Math.PI / 2, side === 'left' ? Math.PI / 2 : Math.PI, false);
    g.strokePath();
    g.beginPath();
    g.arc(arcX, p.bottom, 14, side === 'left' ? -Math.PI / 2 : Math.PI, side === 'left' ? 0 : Math.PI * 1.5, false);
    g.strokePath();
  }
  // Goals: white posts and a net behind the line.
  const nets = {};
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? p.left : p.right;
    const dir = side === 'left' ? -1 : 1;
    const net = scene.add.graphics();
    net.fillStyle(0xffffff, 0.16);
    net.fillRect(Math.min(x0, x0 + dir * cfg.GOAL_DEPTH), cy - cfg.GOAL_HALF, cfg.GOAL_DEPTH, cfg.GOAL_HALF * 2);
    net.lineStyle(1, 0xffffff, 0.5);
    for (let i = 0; i <= 4; i += 1) {
      net.lineBetween(x0 + dir * (cfg.GOAL_DEPTH * i) / 4, cy - cfg.GOAL_HALF, x0 + dir * (cfg.GOAL_DEPTH * i) / 4, cy + cfg.GOAL_HALF);
    }
    for (let i = 0; i <= 7; i += 1) {
      net.lineBetween(Math.min(x0, x0 + dir * cfg.GOAL_DEPTH), cy - cfg.GOAL_HALF + (cfg.GOAL_HALF * 2 * i) / 7, Math.max(x0, x0 + dir * cfg.GOAL_DEPTH), cy - cfg.GOAL_HALF + (cfg.GOAL_HALF * 2 * i) / 7);
    }
    nets[side] = net;
    g.fillStyle(0xffffff, 1);
    g.fillRect(x0 - 3, cy - cfg.GOAL_HALF - 3, 6, 6);
    g.fillRect(x0 - 3, cy + cfg.GOAL_HALF - 3, 6, 6);
    g.fillRect(x0 - 2, cy - cfg.GOAL_HALF, 4, cfg.GOAL_HALF * 2);
  }
  // Crowd: dots with scarves in the two teams' colours, in the surround.
  const crowd = [];
  const colours = [0xe53935, 0xffffff, 0x1e88e5, 0xffd600, 0xff8f00];
  function crowdRow(y0, y1, x0, x1) {
    const n = Math.floor((x1 - x0) / 16);
    for (let i = 0; i < n; i += 1) {
      const x = x0 + 8 + i * 16 + rng.range(-4, 4);
      const y = rng.range(y0, y1);
      const img = scene.add.image(x, y, 'dot');
      img.setTint(rng.pick(colours));
      img.setScale(rng.range(0.9, 1.4));
      crowd.push({ img, baseY: y, phase: rng.range(0, Math.PI * 2), amp: rng.range(2, 6) });
    }
  }
  crowdRow(64, 92, 220, 1240);
  crowdRow(648, 676, 40, 1240);
  crowdRow(120, 620, 36, 64);
  crowdRow(120, 620, 1216, 1244);
  return { crowd, nets };
}

// Crowd bounce: a sine per dot, scaled by excitement (0 calm, 1 erupting).
function updateCrowd(crowd, t, excitement) {
  for (const dot of crowd) {
    const bounce = excitement > 0.02 ? Math.abs(Math.sin(t / 160 + dot.phase)) * dot.amp * excitement : 0;
    dot.img.y = dot.baseY - bounce;
  }
}

SLH.render = { makeTextures, buildPitch, updateCrowd };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.render;
