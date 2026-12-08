// Sunday League Heroes — the decisions: who presses, who holds shape, who
// makes a run, where the keeper dives. Plain module, no Phaser import; it
// works on plain {x, y} objects and returns plain targets.
var SLH = globalThis.SLH || (globalThis.SLH = {});

// Accepts plain {x, y} points and player wrappers (which carry .sprite).
function posOf(p) {
  return p.sprite ? p.sprite : p;
}

function dist(a, b) {
  const pa = posOf(a);
  const pb = posOf(b);
  return Math.hypot(pa.x - pb.x, pa.y - pb.y);
}

function nearestTo(players, point) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = dist(p, point);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Control moves to the teammate nearest the ball when possession changes,
// and never to the goalkeeper.
function chooseControlled(players, ball) {
  const outfield = players.filter((p) => p.role !== 'keeper');
  return nearestTo(outfield, ball);
}

// The keeper stays on the line, shuffles with the ball, and dives toward
// the ball's crossing point. The target never leaves the keeper's box.
function keeperTarget(keeper, ball, pitch, side) {
  const cy = (pitch.top + pitch.bottom) / 2;
  const lineX = side === 'left' ? pitch.left : pitch.right;
  const inset = side === 'left' ? 14 : -14;
  // Shuffle toward where the ball would cross the line, clamped to the mouth.
  const y = Math.max(cy - 90, Math.min(cy + 90, ball.y));
  return { x: lineX + inset, y };
}

// A supporting teammate drops between the ball and their own goal.
function supportPosition(player, ball, ownGoalX, pitch) {
  const midX = (ball.x + ownGoalX) / 2;
  const midY = (ball.y + (pitch.top + pitch.bottom) / 2) / 2;
  // Step sideways off the direct line so the lane stays open.
  const x = Math.max(pitch.left + 20, Math.min(pitch.right - 20, midX + (player.x > midX ? 60 : -60)));
  const y = Math.max(pitch.top + 20, Math.min(pitch.bottom - 20, midY));
  return { x, y };
}

// A forward run into space toward the opponent's goal, offset from the ball.
function runTarget(player, ball, attackGoalX, pitch, rng) {
  const forward = attackGoalX > ball.x ? 1 : -1;
  const x = Math.max(pitch.left + 30, Math.min(pitch.right - 30, ball.x + forward * 180));
  const lane = rng ? rng.range(-90, 90) : 60;
  const y = Math.max(pitch.top + 30, Math.min(pitch.bottom - 30, ball.y + lane));
  return { x, y };
}

SLH.ai = { nearestTo, chooseControlled, keeperTarget, supportPosition, runTarget };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.ai;
