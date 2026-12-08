// Sunday League Heroes — the juice: camera trauma, hit-stop, banner pops.
// Juice never moves a body or stalls the simulation: shake moves the camera
// only, hit-stop scales time and restores from the newest call only, and
// every effect snaps back to its rest value.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createFeel(scene) {
  const feel = {
    trauma: 0,
    hitStopId: 0,
    shakeT: 0,
    addTrauma(amount) {
      this.trauma = Math.min(1, this.trauma + amount);
    },
    // Slow time briefly; only the newest call restores it.
    hitStop(duration, slow) {
      this.hitStopId += 1;
      const id = this.hitStopId;
      scene.time.timeScale = slow || 0.05;
      scene.time.delayedCall(duration * 1000, () => {
        if (id === this.hitStopId) scene.time.timeScale = 1;
      });
    },
    update(dt) {
      const cam = scene.cameras.main;
      if (this.trauma <= 0) {
        if (this.shaking) { cam.scrollX = 0; cam.scrollY = 0; this.shaking = false; }
        return;
      }
      // Decay in real time so the shake never freezes off-centre.
      const realDt = dt / Math.max(scene.time.timeScale, 0.001);
      this.trauma = Math.max(0, this.trauma - 1.4 * realDt);
      this.shakeT += realDt * 30;
      const shake = this.trauma * this.trauma;
      // The camera never follows, so scrolling it shakes the whole view.
      cam.scrollX = 12 * shake * Math.sin(this.shakeT * 1.7);
      cam.scrollY = 8 * shake * Math.sin(this.shakeT * 2.3);
      this.shaking = true;
      if (this.trauma === 0) { cam.scrollX = 0; cam.scrollY = 0; this.shaking = false; }
    },
    // A big text banner that pops in, holds, and fades.
    banner(text, sub, colour) {
      const cx = 640;
      const big = scene.add.text(cx, 300, text, {
        fontSize: '84px', fontStyle: 'bold', color: colour || '#ffffff',
        stroke: '#111111', strokeThickness: 10,
      }).setOrigin(0.5).setScale(0.2).setAlpha(0).setDepth(50);
      scene.tweens.add({ targets: big, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: big, alpha: 0, delay: 1600, duration: 400 });
      let small = null;
      if (sub) {
        small = scene.add.text(cx, 360, sub, {
          fontSize: '30px', color: '#ffffff', stroke: '#111111', strokeThickness: 6,
        }).setOrigin(0.5).setAlpha(0).setDepth(50);
        scene.tweens.add({ targets: small, alpha: 1, duration: 300, delay: 120 });
        scene.tweens.add({ targets: small, alpha: 0, delay: 1600, duration: 400 });
      }
      return { big, small };
    },
    // Confetti in the scorer's colours, falling over the pitch.
    confetti(x, y, colours, rng) {
      for (let i = 0; i < 46; i += 1) {
        const piece = scene.add.rectangle(x, y, 8, 5, rng.pick(colours)).setDepth(49);
        const vx = rng.range(-260, 260);
        const vy = rng.range(-420, -80);
        scene.tweens.add({
          targets: piece, x: x + vx * 1.1, y: y + vy * 0.9 + 520,
          angle: rng.range(-540, 540), alpha: 0, duration: rng.range(900, 1600), ease: 'Cubic.easeIn',
          onComplete: () => piece.destroy(),
        });
      }
    },
  };
  return feel;
}

SLH.feel = { createFeel };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.feel;
