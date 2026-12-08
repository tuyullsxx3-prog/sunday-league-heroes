// Sunday League Heroes — one seeded number generator, one fixed seed.
// Every random-looking thing in the game (ball scatter, AI choices, crowd
// bounce timing) comes from here, so the game plays identically every time.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createRng(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
  };
}

SLH.random = { createRng };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.random;
