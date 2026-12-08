// Sunday League Heroes — what the player's input means: movement, pass,
// shoot, charge, sprint, switch, pause. Plain object; the match scene feeds
// it keyboard and pointer state each frame.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createInput() {
  return {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    shootHeld: false,
    switchPressed: false,
    pausePressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseUsed: false,
    mouseClicked: false,
    clickX: 0,
    clickY: 0,
  };
}

// Aim direction: the mouse cursor when the mouse was used recently, else the
// direction the player is moving, else the direction they face.
function aimDirection(input, facing) {
  if (input.mouseUsed) {
    return { x: input.mouseX, y: input.mouseY };
  }
  if (input.moveX !== 0 || input.moveY !== 0) {
    return { x: input.moveX, y: input.moveY };
  }
  return facing;
}

SLH.input = { createInput, aimDirection };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.input;
