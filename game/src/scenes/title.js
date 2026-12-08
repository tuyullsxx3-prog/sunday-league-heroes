// Sunday League Heroes — title screen: the pitch at dusk, both teams in
// formation, the ball on the centre spot. Kick Off, How to Play, Mute.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function makeButton(scene, x, y, label, cb, audio) {
  const bg = scene.add.rectangle(x, y, 260, 54, 0x1b5e20).setStrokeStyle(2, 0xffffff);
  const text = scene.add.text(x, y, label, { fontSize: '26px', color: '#ffffff' }).setOrigin(0.5);
  const zone = scene.add.zone(x, y, 260, 54).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => bg.setFillStyle(0x2e7d32));
  zone.on('pointerout', () => bg.setFillStyle(0x1b5e20));
  zone.on('pointerdown', () => { if (audio) audio.click(); cb(); });
  return { bg, text, zone };
}

class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const rng = SLH.random.createRng(SLH.config.SEED);
    SLH.render.buildPitch(this, rng);
    // Dusk dim over the pitch.
    this.add.rectangle(640, 360, 1280, 720, 0x0a1f3d, 0.45);
    this.audio = SLH.audio.createAudio();
    this.add.text(640, 150, 'SUNDAY LEAGUE HEROES', {
      fontSize: '64px', fontStyle: 'bold', color: '#ffffff', stroke: '#111111', strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(640, 205, 'Three a side. Two minutes. One muddy pitch.', {
      fontSize: '26px', color: '#ffe082',
    }).setOrigin(0.5);
    // Both teams in formation, ball on the centre spot.
    const formation = [
      ['player-home', 480, 250], ['player-home', 480, 490], ['player-home', 600, 370],
      ['keeper', 100, 370],
      ['player-away', 800, 250], ['player-away', 800, 490], ['player-away', 700, 370],
      ['keeper', 1180, 370],
    ];
    for (const [key, x, y] of formation) this.add.image(x, y, key);
    this.add.image(640, 370, 'ball');
    this.add.text(640, 300, 'Harbour Mudlarks  vs  North Pier Athletic', {
      fontSize: '22px', color: '#ffffff', stroke: '#111111', strokeThickness: 4,
    }).setOrigin(0.5);
    makeButton(this, 640, 440, 'KICK OFF', () => this.scene.start('play', {}), this.audio);
    makeButton(this, 640, 510, 'HOW TO PLAY', () => this.toggleHelp(), this.audio);
    this.help = this.add.container(640, 580).setVisible(false);
    const panel = this.add.rectangle(0, 0, 900, 110, 0x111111, 0.85);
    const lines = this.add.text(0, 0,
      'Move: WASD / arrows    Pass: J or Space (click a teammate to pass to them)\n' +
      'Shoot: K, hold to charge (click open pitch to shoot there)    Sprint: Shift\n' +
      'Switch player: L or Tab    Pause: P or Esc    Pass to a teammate in space, then shoot.',
      { fontSize: '19px', color: '#ffffff', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
    this.help.add([panel, lines]);
    this.muteText = this.add.text(1210, 20, 'Sound: on', { fontSize: '20px', color: '#ffffff' })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.muteText.on('pointerdown', () => {
      const muted = this.audio.toggleMute();
      this.muteText.setText(muted ? 'Sound: off' : 'Sound: on');
    });
    this.add.text(640, 700, 'WASD move  •  J pass  •  K shoot  •  Shift sprint  •  L switch', {
      fontSize: '18px', color: '#cfd8dc',
    }).setOrigin(0.5, 1);
    this.input.keyboard.on('keydown-ENTER', () => this.scene.start('play', {}));
    this.input.keyboard.once('keydown', () => this.audio.ensure());
    this.input.once('pointerdown', () => this.audio.ensure());
  }
  toggleHelp() {
    this.help.setVisible(!this.help.visible);
  }
}

SLH.scenes = SLH.scenes || {};
SLH.scenes.TitleScene = TitleScene;

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.scenes;
