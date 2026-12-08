// Sunday League Heroes — the screenshot staging: reading the page address
// for a shot name and a seed, and putting the game into a fixed,
// deterministic state for that shot (kickoff, play, goal, full time).
var SLH = globalThis.SLH || (globalThis.SLH = {});

function shotParams() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') || '', seed: Number(q.get('seed') || 1) };
}

// Fixed staged states. Positions are explicit, never random, so a retake of
// the same shot renders the same frame.
function stagedState(shot) {
  if (shot === 'play') {
    return {
      scene: 'play', score: { home: 1, away: 0 }, clock: 72,
      ball: { x: 700, y: 330, vx: 340, vy: -80 },
      carrier: { x: 640, y: 350 },
      passTarget: { x: 830, y: 300 },
      comment: 'No. 10 threads it through — No. 7 is away down the right.',
    };
  }
  if (shot === 'goal') {
    return {
      scene: 'play', score: { home: 2, away: 0 }, clock: 41,
      ball: { x: 1215, y: 370, vx: 420, vy: 0 },
      carrier: { x: 1010, y: 370 },
      keeperAway: { x: 1180, y: 315 },
      goal: { team: 'home', name: 'No. 10' },
      comment: 'GOAL! No. 10 finishes it — the Mudlarks double their lead.',
    };
  }
  if (shot === 'finale') {
    return {
      scene: 'end', score: { home: 2, away: 1 },
      stats: {
        home: { shots: 9, onTarget: 6, passes: 24, goals: 2 },
        away: { shots: 6, onTarget: 3, passes: 18, goals: 1 },
      },
      possession: { home: 68, away: 52 },
      manOfMatch: 'No. 10 (Mudlarks)',
    };
  }
  return {
    scene: 'play', score: { home: 0, away: 0 }, clock: 120,
    ball: { x: 640, y: 370, vx: 0, vy: 0 },
    carrier: { x: 600, y: 370 },
    comment: 'Sunday morning, muddy pitch, thirty people on the touchline.',
  };
}

SLH.shots = { shotParams, stagedState };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.shots;
