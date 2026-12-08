// Sunday League Heroes — full-time screen: the final score large, a small
// stats panel, and the man of the match. This screen is the proof that the
// match can end.
var SLH = globalThis.SLH || (globalThis.SLH = {});

class EndScene extends Phaser.Scene {
  constructor() { super('end'); }
  init(data) {
    this.result = data || {};
  }
  create() {
    const rng = SLH.random.createRng(SLH.config.SEED);
    SLH.render.buildPitch(this, rng);
    this.add.rectangle(640, 360, 1280, 720, 0x0a1f3d, 0.55);
    const score = this.result.score || { home: 0, away: 0 };
    const draw = score.home === score.away;
    const winner = score.home > score.away ? 'Mudlarks' : 'North Pier';
    this.add.text(640, 110, draw ? 'FULL TIME — DRAW' : 'FULL TIME', {
      fontSize: '56px', fontStyle: 'bold', color: '#ffffff', stroke: '#111111', strokeThickness: 8,
    }).setOrigin(0.5);
    this.add.text(640, 175, draw ? 'Nobody scored the golden goal.' : `${winner} take it.`, {
      fontSize: '24px', color: '#ffe082',
    }).setOrigin(0.5);
    this.add.text(640, 250, `MUD ${score.home}  -  ${score.away} NPI`, {
      fontSize: '72px', fontStyle: 'bold', color: '#ffffff', stroke: '#111111', strokeThickness: 8,
    }).setOrigin(0.5);
    const stats = this.result.stats || {
      home: { shots: 0, onTarget: 0, passes: 0, goals: 0 },
      away: { shots: 0, onTarget: 0, passes: 0, goals: 0 },
    };
    const poss = this.result.possession || { home: 0, away: 0 };
    const totalPoss = (poss.home + poss.away) || 1;
    const homePoss = Math.round((poss.home / totalPoss) * 100);
    const rows = [
      `Shots        ${stats.home.shots}  -  ${stats.away.shots}`,
      `On target    ${stats.home.onTarget}  -  ${stats.away.onTarget}`,
      `Passes       ${stats.home.passes}  -  ${stats.away.passes}`,
      `Possession   ${homePoss}%  -  ${100 - homePoss}%`,
    ];
    this.add.rectangle(640, 390, 460, 150, 0x111111, 0.85).setStrokeStyle(2, 0xffffff);
    this.add.text(640, 390, rows.join('\n'), {
      fontSize: '22px', color: '#ffffff', align: 'center', lineSpacing: 10,
    }).setOrigin(0.5);
    this.add.text(640, 500, `Man of the match: ${this.result.manOfMatch || 'No. 10 (Mudlarks)'}`, {
      fontSize: '24px', color: '#ffe082',
    }).setOrigin(0.5);
    const audio = SLH.audio.createAudio();
    const btn = (x, y, label, cb) => {
      const bg = this.add.rectangle(x, y, 260, 54, 0x1b5e20).setStrokeStyle(2, 0xffffff);
      const text = this.add.text(x, y, label, { fontSize: '26px', color: '#ffffff' }).setOrigin(0.5);
      const zone = this.add.zone(x, y, 260, 54).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => bg.setFillStyle(0x2e7d32));
      zone.on('pointerout', () => bg.setFillStyle(0x1b5e20));
      zone.on('pointerdown', () => { audio.click(); cb(); });
      return { bg, text, zone };
    };
    btn(500, 590, 'PLAY AGAIN', () => this.scene.start('play', {}));
    btn(780, 590, 'TITLE', () => this.scene.start('title'));
    this.input.keyboard.on('keydown-ENTER', () => this.scene.start('play', {}));
  }
}

SLH.scenes = SLH.scenes || {};
SLH.scenes.EndScene = EndScene;

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.scenes;
