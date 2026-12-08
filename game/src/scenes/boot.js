// Sunday League Heroes — boot: generates the textures, then starts the
// title screen, or a staged shot scene when the page address asks for one.
var SLH = globalThis.SLH || (globalThis.SLH = {});

class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    SLH.render.makeTextures(this);
    const params = SLH.shots.shotParams();
    if (params.shot === 'finale') {
      this.scene.start('end', SLH.shots.stagedState('finale'));
      return;
    }
    if (params.shot === 'start' || params.shot === 'play' || params.shot === 'goal') {
      this.scene.start('play', { staged: SLH.shots.stagedState(params.shot) });
      return;
    }
    this.scene.start('title');
  }
}

SLH.scenes = SLH.scenes || {};
SLH.scenes.BootScene = BootScene;

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.scenes;
