// Sunday League Heroes — stamina: drain, recovery, and what tiredness does
// to speed, pass and shot. Plain module, no Phaser import.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createStamina(cfg) {
  return { value: cfg.MAX, max: cfg.MAX };
}

function updateStamina(s, dt, input, cfg) {
  if (input.sprinting && input.moving) {
    s.value -= cfg.SPRINT_DRAIN * dt;
  } else {
    // Standing still recovers faster than jogging.
    s.value += cfg.RECOVER * (input.moving ? 1 : 1.5) * dt;
  }
  if (s.value < 0) s.value = 0;
  if (s.value > s.max) s.value = s.max;
}

function isTired(s, cfg) {
  const below = cfg ? cfg.TIRED_BELOW : 25;
  return s.value < below;
}

// Speed falls from full to 0.65 as stamina runs from the tired line to zero.
function speedFactor(s, cfg) {
  const below = cfg ? cfg.TIRED_BELOW : 25;
  if (s.value >= below) return 1;
  return 0.65 + 0.35 * (s.value / below);
}

// Shots lose more than passes: a tired player still passes, just softer.
function shotFactor(s, cfg) {
  const below = cfg ? cfg.TIRED_BELOW : 25;
  if (s.value >= below) return 1;
  return 0.65 + 0.35 * (s.value / below);
}

function passFactor(s, cfg) {
  const below = cfg ? cfg.TIRED_BELOW : 25;
  if (s.value >= below) return 1;
  return 0.85 + 0.15 * (s.value / below);
}

SLH.stamina = { createStamina, updateStamina, isTired, speedFactor, shotFactor, passFactor };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.stamina;
