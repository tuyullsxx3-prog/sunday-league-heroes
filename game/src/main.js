// Sunday League Heroes — the game configuration and boot: one game, the
// scene list, the scale mode. One job: starting the game.
var SLH = globalThis.SLH || (globalThis.SLH = {});

const useCanvas = new URLSearchParams(window.location.search).get('renderer') === 'canvas';

const config = {
  type: useCanvas ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: SLH.config.WIDTH,
  height: SLH.config.HEIGHT,
  backgroundColor: '#2a6b2f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [
    SLH.scenes.BootScene,
    SLH.scenes.TitleScene,
    SLH.scenes.PlayScene,
    SLH.scenes.HudScene,
    SLH.scenes.EndScene,
  ],
};

const game = new Phaser.Game(config);
Object.assign(window, { game });

if (typeof module !== 'undefined' && module.exports) module.exports = { config };
