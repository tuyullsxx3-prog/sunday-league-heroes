// Sunday League Heroes — the HUD: scoreboard, clock, stamina bars,
// commentary ticker, hints. It updates from events, never by polling the
// rules every frame; the initial values are set once on connect, because
// events do not replay.
var SLH = globalThis.SLH || (globalThis.SLH = {});

class HudScene extends Phaser.Scene {
  constructor() { super('hud'); }
  create() {
    const cfg = SLH.config;
    // Scoreboard: dark panel, top centre, with the clock inside it.
    this.add.rectangle(640, 32, 420, 64, 0x111111, 0.88).setStrokeStyle(2, 0xffffff);
    this.scoreText = this.add.text(640, 22, 'MUD 0 - 0 NPI', {
      fontSize: '26px', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5);
    this.clockText = this.add.text(640, 44, '', { fontSize: '16px', color: '#ffe082' }).setOrigin(0.5, 0);
    // Stamina bars, top left, for the three home outfielders.
    this.add.text(16, 12, 'MUDLARKS', { fontSize: '16px', fontStyle: 'bold', color: '#ffffff' });
    this.bars = [];
    const names = ['No. 10', 'No. 7', 'No. 8'];
    for (let i = 0; i < 3; i += 1) {
      const y = 36 + i * 20;
      this.add.text(16, y, names[i], { fontSize: '14px', color: '#ffffff' });
      this.add.rectangle(80, y + 7, 110, 10, 0x333333).setOrigin(0, 0.5);
      const fill = this.add.rectangle(80, y + 7, 110, 10, 0x66bb6a).setOrigin(0, 0.5);
      this.bars.push(fill);
    }
    // Commentary ticker and hints, bottom.
    this.commentText = this.add.text(640, 690, '', {
      fontSize: '20px', color: '#ffffff', stroke: '#111111', strokeThickness: 4,
    }).setOrigin(0.5, 1);
    this.add.text(640, 716, 'J pass   •   K shoot (hold to charge)   •   Shift sprint   •   L switch   •   P pause', {
      fontSize: '16px', color: '#cfd8dc',
    }).setOrigin(0.5, 1);
    // Mute, top right.
    this.muteText = this.add.text(1260, 12, 'Sound: on', { fontSize: '18px', color: '#ffffff' })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.muteText.on('pointerdown', () => {
      const play = this.scene.get('play');
      if (play && play.audio) {
        const muted = play.audio.toggleMute();
        this.muteText.setText(muted ? 'Sound: off' : 'Sound: on');
      }
    });
    // Event-driven updates; set the initial value once on connect.
    const onScore = () => {
      const h = this.registry.get('scoreHome') || 0;
      const a = this.registry.get('scoreAway') || 0;
      this.scoreText.setText(`MUD ${h} - ${a} NPI`);
    };
    const onClock = () => {
      const secs = Math.max(0, Math.ceil(this.registry.get('clock') || 0));
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, '0');
      const period = this.registry.get('period') || '';
      this.clockText.setText(`${mm}:${ss}  ${period}`);
    };
    const onComment = () => this.commentText.setText(this.registry.get('comment') || '');
    this.registry.events.on('changedata-scoreHome', onScore);
    this.registry.events.on('changedata-scoreAway', onScore);
    this.registry.events.on('changedata-clock', onClock);
    this.registry.events.on('changedata-period', onClock);
    this.registry.events.on('changedata-comment', onComment);
    onScore();
    onClock();
    onComment();
    this.events.once('shutdown', () => {
      this.registry.events.off('changedata-scoreHome', onScore);
      this.registry.events.off('changedata-scoreAway', onScore);
      this.registry.events.off('changedata-clock', onClock);
      this.registry.events.off('changedata-period', onClock);
      this.registry.events.off('changedata-comment', onComment);
    });
    // Stamina arrives as a small event a few times a second.
    this.events.on('stamina', (values) => {
      for (let i = 0; i < 3; i += 1) {
        const v = values[i] === undefined ? 100 : values[i];
        this.bars[i].width = 110 * (v / 100);
        this.bars[i].setFillStyle(v < 25 ? 0xef5350 : 0x66bb6a);
      }
    });
  }
}

SLH.scenes = SLH.scenes || {};
SLH.scenes.HudScene = HudScene;

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.scenes;
