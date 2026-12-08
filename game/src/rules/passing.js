// Sunday League Heroes — choosing the pass target and the pass itself:
// direction, speed, interception. Plain module, no Phaser import.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Best-placed teammate in the aim direction: aligned with the aim, near
// enough to reach, and in space. Returns the teammate object or null.
function choosePassTarget(carrier, mates, aim, pitch) {
  let best = null;
  let bestScore = -Infinity;
  const aimLen = Math.hypot(aim.x, aim.y) || 1;
  const ax = aim.x / aimLen;
  const ay = aim.y / aimLen;
  for (const mate of mates) {
    if (mate === carrier) continue;
    if (pitch && (mate.x < pitch.left || mate.x > pitch.right || mate.y < pitch.top || mate.y > pitch.bottom)) continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) continue;
    const align = (dx * ax + dy * ay) / d; // 1 = straight at the aim
    if (align < -0.2) continue; // never pass backwards against the aim
    const score = align * 2 - d / 600;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (best) return best;
  // No teammate ahead: fall back to the nearest teammate, even behind.
  let nearest = null;
  let nearestD = Infinity;
  for (const mate of mates) {
    if (mate === carrier) continue;
    if (pitch && (mate.x < pitch.left || mate.x > pitch.right || mate.y < pitch.top || mate.y > pitch.bottom)) continue;
    const d = dist(carrier, mate);
    if (d < nearestD) { nearestD = d; nearest = mate; }
  }
  return nearest;
}

function passVelocity(from, to, speed) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: (dx / d) * speed, y: (dy / d) * speed };
}

// True when an opponent stands close enough to the pass line to cut it out.
function isIntercepted(from, to, opponents, radius) {
  const r = radius === undefined ? 26 : radius;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lenSq = dx * dx + dy * dy || 1;
  for (const o of opponents) {
    let t = ((o.x - from.x) * dx + (o.y - from.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = from.x + t * dx;
    const py = from.y + t * dy;
    if (Math.hypot(o.x - px, o.y - py) < r) return true;
  }
  return false;
}

SLH.passing = { choosePassTarget, passVelocity, isIntercepted };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.passing;
