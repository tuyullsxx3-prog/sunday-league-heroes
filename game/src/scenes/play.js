// Sunday League Heroes — the match scene: the pitch, the players, the ball,
// the input, the camera. It reads the rules modules and draws them; it holds
// no rules of its own.
var SLH = globalThis.SLH || (globalThis.SLH = {});

const IDLE_LINES = [
  'The Mudlarks have not won since March. Nobody remembers March.',
  'Thirty people on the touchline, and every one of them a manager.',
  'The ball is muddy. The pitch is muddier.',
  'North Pier pass it about like they mean it.',
  'Somewhere, a dog has stolen a training cone.',
];

class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }
  init(data) {
    this.staged = (data && data.staged) || null;
  }
  create() {
    const cfg = SLH.config;
    this.cfg = cfg;
    this.rng = SLH.random.createRng(cfg.SEED);
    this.match = SLH.match.createMatch(cfg);
    this.audio = SLH.audio.createAudio();
    this.feel = SLH.feel.createFeel(this);
    this.inputState = SLH.input.createInput();
    this.excitement = 0;
    this.paused = false;
    this.celebrating = false;
    this.ended = false;
    this.charge = 0;
    this.charging = false;
    this.ballZ = 0;
    this.passTarget = null;
    this.passActive = false;
    this.saveCooldown = 0;
    this.aiTimer = 0;
    this.staminaTimer = 0;
    this.commentTimer = 0;
    this.lastTouchTeam = 'home';
    this.trail = [];
    this.aim = { x: 1, y: 0 };

    const pitch = SLH.render.buildPitch(this, this.rng);
    this.crowd = pitch.crowd;
    this.nets = pitch.nets;
    this.physics.world.setBounds(cfg.PITCH.left, cfg.PITCH.top, cfg.PITCH.right - cfg.PITCH.left, cfg.PITCH.bottom - cfg.PITCH.top);

    this.buildWalls();
    this.buildPlayers();
    this.buildBall();

    // Colliders, registered once here.
    this.physics.add.collider(this.ball, this.walls);
    this.physics.add.collider(this.ball, this.posts);
    this.physics.add.collider(this.playersGroup, this.playersGroup);
    this.physics.add.collider(this.playersGroup, this.walls);
    this.physics.add.collider(this.ball, this.playersGroup);

    // Stamina bars under each player.
    this.staminaGfx = this.add.graphics().setDepth(20);
    // Controlled-player ring and ball shadow.
    this.ringGfx = this.add.graphics().setDepth(19);
    this.shadowGfx = this.add.graphics().setDepth(1);
    this.trailGfx = this.add.graphics().setDepth(2);
    this.chargeGfx = this.add.graphics().setDepth(21);

    this.bindInput();
    this.setupKickoff(this.match.kickoffTeam);

    // HUD: set the initial values once, then launch it.
    this.registry.set('scoreHome', 0);
    this.registry.set('scoreAway', 0);
    this.registry.set('clock', cfg.MATCH_SECONDS);
    this.registry.set('period', '1ST HALF');
    this.registry.set('comment', IDLE_LINES[0]);
    if (!this.scene.isActive('hud')) this.scene.launch('hud');

    // Test hook: the headless playtest reads state through this.
    window.__playScene = this;
    window.__state = () => ({
      score: [this.match.home, this.match.away],
      clock: Math.round(this.match.clock * 10) / 10,
      period: this.match.period,
      status: this.match.status,
      ball: { x: Math.round(this.ball.x), y: Math.round(this.ball.y), speed: Math.round(this.ball.body.velocity.length()) },
      controlled: this.controlled ? this.controlled.name : null,
      possession: this.lastTouchTeam,
    });

    if (this.staged) this.applyStaged(this.staged);
    else this.audio.whistle(false);
    this.setComment(IDLE_LINES[0]);
  }

  buildWalls() {
    const p = this.cfg.PITCH;
    const cy = (p.top + p.bottom) / 2;
    this.walls = this.physics.add.staticGroup();
    const wall = (x, y, w, h) => {
      const r = this.add.rectangle(x, y, w, h, 0xffffff, 0);
      this.physics.add.existing(r, true);
      this.walls.add(r);
      return r;
    };
    wall(640, p.top - 10, p.right - p.left + 40, 20);
    wall(640, p.bottom + 10, p.right - p.left + 40, 20);
    const mouthTop = cy - this.cfg.GOAL_HALF;
    const mouthBottom = cy + this.cfg.GOAL_HALF;
    wall(p.left - 10, (p.top + mouthTop) / 2, 20, mouthTop - p.top);
    wall(p.left - 10, (mouthBottom + p.bottom) / 2, 20, p.bottom - mouthBottom);
    wall(p.right + 10, (p.top + mouthTop) / 2, 20, mouthTop - p.top);
    wall(p.right + 10, (mouthBottom + p.bottom) / 2, 20, p.bottom - mouthBottom);
    this.posts = this.physics.add.staticGroup();
    const post = (x, y) => {
      const r = this.add.rectangle(x, y, 14, 14, 0xffffff, 0);
      this.physics.add.existing(r, true);
      this.posts.add(r);
      return r;
    };
    post(p.left, mouthTop);
    post(p.left, mouthBottom);
    post(p.right, mouthTop);
    post(p.right, mouthBottom);
    // Net backs: the ball stops inside the net instead of flying past it.
    wall(p.left - this.cfg.GOAL_DEPTH - 10, cy, 20, this.cfg.GOAL_HALF * 2);
    wall(p.right + this.cfg.GOAL_DEPTH + 10, cy, 20, this.cfg.GOAL_HALF * 2);
  }

  buildPlayers() {
    this.playersGroup = this.physics.add.group();
    this.players = [];
    const mk = (team, role, name, x, y) => {
      const key = role === 'keeper' ? 'keeper' : team === 'home' ? 'player-home' : 'player-away';
      const sprite = this.physics.add.sprite(x, y, key);
      sprite.body.setCircle(this.cfg.PLAYER_RADIUS, 11, 11);
      sprite.setCollideWorldBounds(false);
      sprite.setDrag(600);
      sprite.setMaxVelocity(400);
      this.playersGroup.add(sprite);
      const p = {
        sprite, team, role, name,
        stamina: SLH.stamina.createStamina(this.cfg.STAMINA),
        target: null, shootCooldown: 0, passCooldown: 0, goals: 0, passes: 0,
        facing: { x: team === 'home' ? 1 : -1, y: 0 },
        recvBoostUntil: 0, sprinting: false,
      };
      this.players.push(p);
      return p;
    };
    this.home10 = mk('home', 'outfield', 'No. 10', 600, 370);
    this.home7 = mk('home', 'outfield', 'No. 7', 470, 240);
    this.home8 = mk('home', 'outfield', 'No. 8', 470, 500);
    this.homeKeeper = mk('home', 'keeper', 'Keeper', 104, 370);
    this.away9 = mk('away', 'outfield', 'No. 9', 790, 300);
    this.away4 = mk('away', 'outfield', 'No. 4', 790, 440);
    this.away2 = mk('away', 'outfield', 'No. 2', 900, 370);
    this.awayKeeper = mk('away', 'keeper', 'Keeper', 1176, 370);
    this.controlled = this.home10;
  }

  buildBall() {
    this.ball = this.physics.add.sprite(640, 370, 'ball');
    this.ball.body.setCircle(this.cfg.BALL_RADIUS, 8, 8);
    this.ball.setDrag(this.cfg.BALL_DRAG);
    this.ball.setBounce(0.55);
    this.ball.setMaxVelocity(this.cfg.SHOT_MAX);
  }

  bindInput() {
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,J,K,L,P,SPACE,SHIFT,TAB,UP,DOWN,LEFT,RIGHT,ESC');
    kb.on('keydown-J', () => { this.inputState.passPressed = true; });
    kb.on('keydown-SPACE', () => { this.inputState.passPressed = true; });
    kb.on('keydown-L', () => { this.inputState.switchPressed = true; });
    kb.on('keydown-TAB', () => { this.inputState.switchPressed = true; });
    kb.on('keydown-P', () => { this.inputState.pausePressed = true; });
    kb.on('keydown-ESC', () => { this.inputState.pausePressed = true; });
    kb.on('keydown-K', () => { this.charging = true; this.charge = 0; });
    kb.on('keyup-K', () => { this.releaseShot(); });
    this.input.on('pointermove', (pointer) => {
      this.inputState.mouseX = pointer.worldX;
      this.inputState.mouseY = pointer.worldY;
      this.inputState.mouseUsed = true;
    });
    this.input.on('pointerdown', (pointer) => {
      this.inputState.mouseX = pointer.worldX;
      this.inputState.mouseY = pointer.worldY;
      this.inputState.mouseUsed = true;
      this.inputState.mouseClicked = true;
      this.inputState.clickX = pointer.worldX;
      this.inputState.clickY = pointer.worldY;
    });
    kb.on('keydown', () => this.audio.ensure());
    this.input.once('pointerdown', () => this.audio.ensure());
  }

  setupKickoff(team) {
    const p = this.cfg.PITCH;
    const cy = (p.top + p.bottom) / 2;
    const homeFirst = team === 'home';
    const spots = homeFirst ? {
      'No. 10': [600, cy], 'No. 7': [470, 240], 'No. 8': [470, 500],
      'No. 9': [790, 300], 'No. 4': [790, 440], 'No. 2': [900, cy],
    } : {
      'No. 10': [490, 300], 'No. 7': [490, 440], 'No. 8': [380, cy],
      'No. 9': [680, cy], 'No. 4': [810, 240], 'No. 2': [810, 500],
    };
    for (const pl of this.players) {
      const s = spots[pl.name] || [pl.sprite.x, pl.sprite.y];
      pl.sprite.body.reset(s[0], s[1]);
      pl.sprite.body.setVelocity(0, 0);
      pl.target = null;
    }
    this.homeKeeper.sprite.body.reset(104, cy);
    this.awayKeeper.sprite.body.reset(1176, cy);
    this.ball.body.reset(640, cy);
    this.ball.body.setVelocity(0, 0);
    this.ballZ = 0;
    this.passActive = false;
    this.trail = [];
    this.controlled = SLH.ai.chooseControlled(
      this.players.filter((q) => q.team === team), this.ball);
    this.lastTouchTeam = team;
  }

  // ---- actions -----------------------------------------------------------

  carrier() {
    let best = null;
    let bestD = 46;
    for (const pl of this.players) {
      const d = Math.hypot(pl.sprite.x - this.ball.x, pl.sprite.y - this.ball.y);
      if (d < bestD) { bestD = d; best = pl; }
    }
    return best;
  }

  doPass(target) {
    const from = { x: this.ball.x, y: this.ball.y };
    const v = SLH.passing.passVelocity(from, target, this.cfg.PASS_SPEED * SLH.stamina.passFactor(this.controlled.stamina));
    this.ball.body.setVelocity(v.x, v.y);
    this.passTarget = target;
    this.passActive = true;
    this.controlled.passes += 1;
    this.match.stats[this.controlled.team].passes += 1;
    this.audio.kick(0.4);
    this.feel.addTrauma(0.12);
    const opp = this.players.filter((q) => q.team !== this.controlled.team);
    if (SLH.passing.isIntercepted(from, target, opp.map((q) => q.sprite))) {
      this.setComment('That pass is into traffic — it could be cut out.');
    }
  }

  doShoot(power, dir) {
    const len = Math.hypot(dir.x, dir.y) || 1;
    const f = SLH.stamina.shotFactor(this.controlled.stamina);
    const speed = Math.min(this.cfg.SHOT_MAX, power * f);
    const scatter = this.rng.range(-0.06, 0.06);
    const dx = dir.x / len;
    const dy = dir.y / len;
    const rx = dx * Math.cos(scatter) - dy * Math.sin(scatter);
    const ry = dx * Math.sin(scatter) + dy * Math.cos(scatter);
    this.ball.body.setVelocity(rx * speed, ry * speed);
    this.ballZ = 26 * (this.charge || 0);
    this.match.stats[this.controlled.team].shots += 1;
    // On target: the shot line meets the attacked goal line inside the mouth.
    const goalX = this.controlled.team === 'home' ? this.cfg.PITCH.right : this.cfg.PITCH.left;
    const t = (goalX - this.ball.x) / (rx || 0.001);
    if (t > 0) {
      const yAt = this.ball.y + ry * t;
      const cy = (this.cfg.PITCH.top + this.cfg.PITCH.bottom) / 2;
      if (Math.abs(yAt - cy) < this.cfg.GOAL_HALF) this.match.stats[this.controlled.team].onTarget += 1;
    }
    this.audio.kick(0.5 + 0.5 * (power / this.cfg.SHOT_MAX));
    this.feel.addTrauma(0.3);
    this.charge = 0;
    this.charging = false;
  }

  releaseShot() {
    if (!this.charging) return;
    const c = this.carrier();
    if (c === this.controlled) {
      const dir = this.aimDir();
      this.doShoot(470 + 230 * Math.min(1, this.charge), dir);
    }
    this.charge = 0;
    this.charging = false;
  }

  aimDir() {
    if (this.inputState.mouseUsed) {
      const dx = this.inputState.mouseX - this.ball.x;
      const dy = this.inputState.mouseY - this.ball.y;
      if (Math.hypot(dx, dy) > 20) return { x: dx, y: dy };
    }
    const inp = this.inputState;
    if (inp.moveX !== 0 || inp.moveY !== 0) return { x: inp.moveX, y: inp.moveY };
    return this.aim;
  }

  switchPlayer() {
    const mates = this.players.filter((q) => q.team === 'home' && q.role !== 'keeper' && q !== this.controlled);
    if (!mates.length) return;
    this.controlled = SLH.ai.nearestTo(mates, this.ball);
    this.audio.click();
  }

  // ---- goals -------------------------------------------------------------

  onGoal(team, scorer) {
    if (this.match.status !== 'play') return;
    const ok = SLH.match.registerGoal(this.match, team, scorer.name);
    if (!ok) return;
    scorer.goals += 1;
    this.celebrating = true;
    this.excitement = 1;
    this.ball.body.setVelocity(0, 0);
    this.audio.cheer();
    this.audio.whistle(false);
    this.feel.addTrauma(0.8);
    this.feel.hitStop(0.12, 0.05);
    const home = team === 'home';
    this.feel.banner('GOAL!', `${scorer.name} scores for the ${home ? 'Mudlarks' : 'North Pier'}`, home ? '#ff8a80' : '#90caf9');
    this.feel.confetti(this.ball.x, this.ball.y, home ? [0xe53935, 0xffffff] : [0x1e88e5, 0xffffff], this.rng);
    this.setComment(home ? `GOAL! ${scorer.name} finishes it — the Mudlarks lead.` : `GOAL! ${scorer.name} scores for North Pier.`);
    this.syncRegistry();
    this.time.delayedCall(2600, () => {
      this.celebrating = false;
      SLH.match.resetKickoff(this.match);
      if (SLH.match.isFullTime(this.match)) { this.endMatch(); return; }
      this.setupKickoff(this.match.kickoffTeam);
      this.audio.whistle(false);
      this.setComment(this.match.period === 'extra' ? 'Golden goal — the next goal wins it.' : 'Back underway from the centre spot.');
      this.syncRegistry();
    });
  }

  endMatch() {
    if (this.ended) return;
    this.ended = true;
    this.audio.whistle(true);
    const all = this.players.filter((p) => p.role !== 'keeper');
    all.sort((a, b) => (b.goals - a.goals) || (b.passes - a.passes));
    const mom = all[0];
    const data = {
      score: { home: this.match.home, away: this.match.away },
      stats: this.match.stats,
      possession: this.match.possession,
      manOfMatch: `${mom.name} (${mom.team === 'home' ? 'Mudlarks' : 'North Pier'})`,
    };
    this.time.delayedCall(700, () => {
      this.scene.stop('hud');
      this.scene.start('end', data);
    });
  }

  // ---- per-frame ----------------------------------------------------------

  setComment(text) {
    this.registry.set('comment', text);
  }

  syncRegistry() {
    this.registry.set('scoreHome', this.match.home);
    this.registry.set('scoreAway', this.match.away);
    this.registry.set('clock', this.match.clock);
    this.registry.set('period', SLH.match.periodLabel(this.match));
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.feel.update(dt);
    SLH.render.updateCrowd(this.crowd, time, this.excitement);
    this.excitement = Math.max(0, this.excitement - 0.12 * dt);
    if (this.saveCooldown > 0) this.saveCooldown -= dt;

    if (this.staged) return; // staged shots hold one fixed frame

    if (this.inputState.pausePressed) {
      this.inputState.pausePressed = false;
      this.togglePause();
    }
    if (this.paused) return;

    const inp = this.inputState;
    const k = this.keys;
    inp.moveX = ((k.RIGHT.isDown || k.D.isDown) ? 1 : 0) - ((k.LEFT.isDown || k.A.isDown) ? 1 : 0);
    inp.moveY = ((k.DOWN.isDown || k.S.isDown) ? 1 : 0) - ((k.UP.isDown || k.W.isDown) ? 1 : 0);
    inp.sprint = k.SHIFT.isDown;
    inp.shootHeld = k.K.isDown;

    // Clock.
    const ballSpeed = this.ball.body.velocity.length();
    SLH.match.stepMatch(this.match, dt, { ballDead: ballSpeed < 25, possession: this.lastTouchTeam });
    const clockSec = Math.ceil(this.match.clock);
    if (clockSec !== this.lastClockSec) {
      this.lastClockSec = clockSec;
      this.registry.set('clock', this.match.clock);
      this.registry.set('period', SLH.match.periodLabel(this.match));
    }
    if (SLH.match.isFullTime(this.match) && !this.celebrating) {
      this.endMatch();
      return;
    }

    // During a goal celebration the players hold still; the clock keeps
    // running and the visuals stay alive.
    if (this.celebrating) {
      this.clampToPitch();
      this.drawBallFx();
      this.drawStaminaBars();
      this.drawRing();
      return;
    }

    // Controlled player movement.
    const c = this.controlled;
    const moveLen = Math.hypot(inp.moveX, inp.moveY);
    if (moveLen > 0) {
      this.aim = { x: inp.moveX / moveLen, y: inp.moveY / moveLen };
      c.facing = { x: this.aim.x, y: this.aim.y };
    }
    const sprinting = inp.sprint && moveLen > 0 && c.stamina.value > 0;
    const speed = this.cfg.PLAYER_SPEED * SLH.stamina.speedFactor(c.stamina) * (sprinting ? this.cfg.SPRINT_MULT : 1);
    if (this.charging && this.carrier() === c) {
      c.sprite.body.setVelocity(0, 0); // a charged shot roots the shooter
      this.charge = Math.min(1, this.charge + dt);
    } else if (moveLen > 0) {
      c.sprite.body.setVelocity((inp.moveX / moveLen) * speed, (inp.moveY / moveLen) * speed);
    } else {
      c.sprite.body.setVelocity(0, 0);
    }
    c.sprite.setRotation(Math.atan2(c.facing.y, c.facing.x) + Math.PI / 2);
    SLH.stamina.updateStamina(c.stamina, dt, { sprinting, moving: moveLen > 0 }, this.cfg.STAMINA);
    c.sprinting = sprinting;

    // Pass / switch / mouse.
    if (inp.passPressed) {
      inp.passPressed = false;
      if (this.carrier() === c) {
        const mates = this.players.filter((q) => q.team === 'home' && q.role !== 'keeper' && q !== c);
        const target = SLH.passing.choosePassTarget(c.sprite, mates.map((q) => q.sprite), this.aimDir(), this.cfg.PITCH);
        if (target) this.doPass(target);
      }
    }
    if (inp.switchPressed) {
      inp.switchPressed = false;
      this.switchPlayer();
    }
    if (inp.mouseClicked) {
      inp.mouseClicked = false;
      this.handleClick();
    }

    // AI, a few times a second.
    this.aiTimer += dt;
    if (this.aiTimer > 0.15) {
      this.aiTimer = 0;
      this.aiTick(dt);
    }
    this.moveAi(dt);
    this.moveKeepers(dt);

    // Dribble: a slow ball near its carrier sticks to their feet.
    this.dribble(dt);
    this.clampToPitch();

    // Clearance: a ball pinned against a wall with nobody moving it gets
    // cleared upfield by the nearest AI outfielder, so play never stalls.
    const bSpeed = this.ball.body.velocity.length();
    if (bSpeed < 30) this.ballStill = (this.ballStill || 0) + dt;
    else this.ballStill = 0;
    if ((this.ballStill || 0) > 2) {
      const p = this.cfg.PITCH;
      const nearWall = this.ball.x < p.left + 50 || this.ball.x > p.right - 50 ||
        this.ball.y < p.top + 50 || this.ball.y > p.bottom - 50;
      if (nearWall && !this.celebrating) {
        const clearer = SLH.ai.nearestTo(
          this.players.filter((q) => q.role !== 'keeper' && q !== this.controlled), this.ball);
        // Only a player standing over the ball can clear it.
        if (clearer && Math.hypot(clearer.sprite.x - this.ball.x, clearer.sprite.y - this.ball.y) < 70) {
          this.ballStill = 0;
          const dir = { x: 640 - this.ball.x, y: 370 - this.ball.y };
          const len = Math.hypot(dir.x, dir.y) || 1;
          this.ball.body.setVelocity((dir.x / len) * 520, (dir.y / len) * 520);
          this.setComment('Cleared upfield — the scrum breaks.');
        }
      }
    }

    // Possession + auto-switch on a change of possession.
    const car = this.carrier();
    if (car) {
      if (car.team !== this.lastTouchTeam) {
        this.lastTouchTeam = car.team;
        if (car.team === 'home' && car.role !== 'keeper') this.controlled = car;
      }
      if (car.team === 'home' && this.passActive && this.passTarget) {
        const tp = this.players.find((q) => q.sprite === this.passTarget);
        if (tp && tp !== this.controlled) tp.recvBoostUntil = time + 400;
      }
    }

    // Pass interception.
    if (this.passActive) {
      const foes = this.players.filter((q) => q.team !== this.lastTouchTeam);
      for (const foe of foes) {
        if (Math.hypot(foe.sprite.x - this.ball.x, foe.sprite.y - this.ball.y) < 24) {
          this.passActive = false;
          this.ball.body.velocity.scale(0.25);
          this.setComment('Cut out! The pass never arrived.');
          break;
        }
      }
      const tp = this.players.find((q) => q.sprite === this.passTarget);
      if (tp && Math.hypot(tp.sprite.x - this.ball.x, tp.sprite.y - this.ball.y) < 30) {
        this.passActive = false;
      }
    }

    // Keeper saves.
    this.keeperSaveCheck();

    // Goals.
    const goal = SLH.match.checkGoal(
      { x: this.ball.x, y: this.ball.y, r: this.cfg.BALL_RADIUS, vx: this.ball.body.velocity.x },
      this.cfg.PITCH, this.cfg.GOAL_HALF);
    if (goal) {
      const scorer = this.players.find((q) => q.team === goal && q.role !== 'keeper' &&
        Math.hypot(q.sprite.x - this.ball.x, q.sprite.y - this.ball.y) < 500) || this.controlled;
      this.onGoal(goal, scorer);
      return;
    }

    // Ball rise from a charged shot.
    if (this.ballZ > 0) this.ballZ = Math.max(0, this.ballZ - 42 * dt);
    this.drawBallFx();
    this.drawStaminaBars();
    this.drawRing();

    // Stamina event for the HUD, a few times a second.
    this.staminaTimer += dt;
    if (this.staminaTimer > 0.25) {
      this.staminaTimer = 0;
      this.scene.get('hud').events.emit('stamina', [
        this.home10.stamina.value, this.home7.stamina.value, this.home8.stamina.value,
      ]);
    }
    // Idle commentary.
    this.commentTimer += dt;
    if (this.commentTimer > 7) {
      this.commentTimer = 0;
      this.setComment(this.rng.pick(IDLE_LINES));
    }
  }

  handleClick() {
    const c = this.controlled;
    if (this.carrier() !== c) return;
    const click = { x: this.inputState.clickX, y: this.inputState.clickY };
    const mate = this.players.find((q) => q.team === 'home' && q.role !== 'keeper' && q !== c &&
      Math.hypot(q.sprite.x - click.x, q.sprite.y - click.y) < 34);
    if (mate) {
      this.doPass(mate.sprite);
      return;
    }
    const dir = { x: click.x - this.ball.x, y: click.y - this.ball.y };
    if (Math.hypot(dir.x, dir.y) > 30) this.doShoot(520, dir);
  }

  dribble(dt) {
    const car = this.carrier();
    if (!car) return;
    const bs = this.ball.body.velocity.length();
    if (bs > 320) return;
    const pv = car.sprite.body.velocity;
    const pl = Math.hypot(pv.x, pv.y) || 1;
    const fx = pv.x / pl;
    const fy = pv.y / pl;
    // The dribble target stays inside the pitch: a carrier shoving the ball
    // at a wall must never squeeze it through the wall.
    const r = this.cfg.BALL_RADIUS;
    const p = this.cfg.PITCH;
    const tx = Math.max(p.left + r, Math.min(p.right - r, car.sprite.x + fx * 24));
    const ty = Math.max(p.top + r, Math.min(p.bottom - r, car.sprite.y + fy * 24));
    this.ball.body.setVelocity((tx - this.ball.x) * 12 + pv.x * 0.9, (ty - this.ball.y) * 12 + pv.y * 0.9);
  }

  // Safety net: nothing may leave the pitch except the ball inside a goal
  // mouth (up to the back of the net). Arcade can squeeze a body through a
  // wall when it is sandwiched; this puts it back.
  clampToPitch() {
    const p = this.cfg.PITCH;
    const cy = (p.top + p.bottom) / 2;
    const b = this.ball;
    const inMouth = b.y > cy - this.cfg.GOAL_HALF && b.y < cy + this.cfg.GOAL_HALF;
    const r = this.cfg.BALL_RADIUS;
    const minX = inMouth ? p.left - this.cfg.GOAL_DEPTH + r : p.left + r;
    const maxX = inMouth ? p.right + this.cfg.GOAL_DEPTH - r : p.right - r;
    if (b.x < minX || b.x > maxX || b.y < p.top + r || b.y > p.bottom - r) {
      b.body.reset(
        Math.max(minX, Math.min(maxX, b.x)),
        Math.max(p.top + r, Math.min(p.bottom - r, b.y)));
    }
    const pr = this.cfg.PLAYER_RADIUS;
    for (const pl of this.players) {
      const s = pl.sprite;
      if (s.x < p.left + pr || s.x > p.right - pr || s.y < p.top + pr || s.y > p.bottom - pr) {
        s.body.reset(
          Math.max(p.left + pr, Math.min(p.right - pr, s.x)),
          Math.max(p.top + pr, Math.min(p.bottom - pr, s.y)));
      }
    }
  }

  aiTick(dt) {
    const car = this.carrier();
    const ballTeam = car ? car.team : null;
    for (const pl of this.players) {
      if (pl === this.controlled) continue;
      if (pl.role === 'keeper') continue;
      pl.passCooldown = Math.max(0, (pl.passCooldown || 0) - 0.15);
      const isCarrier = car === pl;
      const attackX = pl.team === 'home' ? this.cfg.PITCH.right : this.cfg.PITCH.left;
      const ownX = pl.team === 'home' ? this.cfg.PITCH.left : this.cfg.PITCH.right;
      if (isCarrier) {
        // Dribble toward goal; shoot close in, pass when a mate is better placed.
        const distGoal = Math.abs(attackX - this.ball.x);
        pl.shootCooldown -= 0.15;
        if (distGoal < 320 && pl.shootCooldown <= 0) {
          pl.shootCooldown = 3 + this.rng.range(0, 2);
          const cy = (this.cfg.PITCH.top + this.cfg.PITCH.bottom) / 2;
          const aimY = cy + (this.rng.next() < 0.5 ? -1 : 1) * this.rng.range(20, 55);
          const dir = { x: attackX - this.ball.x, y: aimY - this.ball.y };
          const len = Math.hypot(dir.x, dir.y) || 1;
          const power = this.rng.range(500, 620);
          this.ball.body.setVelocity((dir.x / len) * power, (dir.y / len) * power);
          this.match.stats[pl.team].shots += 1;
          this.match.stats[pl.team].onTarget += 1;
          this.audio.kick(0.7);
          this.feel.addTrauma(0.25);
          pl.target = { x: this.ball.x, y: this.ball.y };
          continue;
        }
        const mates = this.players.filter((q) => q.team === pl.team && q.role !== 'keeper' && q !== pl);
        const aim = { x: attackX - this.ball.x, y: 0 };
        const target = SLH.passing.choosePassTarget(pl.sprite, mates.map((q) => q.sprite), aim, this.cfg.PITCH);
        if (target && pl.passCooldown <= 0 && this.rng.next() < 0.45) {
          const v = SLH.passing.passVelocity(this.ball, target, this.cfg.PASS_SPEED);
          this.ball.body.setVelocity(v.x, v.y);
          pl.passes += 1;
          pl.passCooldown = 1.5;
          this.match.stats[pl.team].passes += 1;
          this.audio.kick(0.4);
          pl.target = { x: this.ball.x, y: this.ball.y };
          continue;
        }
        pl.target = { x: attackX, y: this.ball.y + this.rng.range(-40, 40) };
        // Never drive the ball into a side wall: stay infield, and when the
        // ball is pinned at a wall, carry it along the wall toward the mouth.
        const p = this.cfg.PITCH;
        const cy = (p.top + p.bottom) / 2;
        if (this.ball.x < p.left + 40 || this.ball.x > p.right - 40) {
          pl.target = {
            x: this.ball.x + (attackX > this.ball.x ? 60 : -60),
            y: cy + (this.ball.y < cy ? 60 : -60),
          };
        } else {
          pl.target.x = Math.max(p.left + 40, Math.min(p.right - 40, pl.target.x));
        }
      } else if (ballTeam === pl.team) {
        // Attacking without the ball: make a run or drop short.
        const nearest = SLH.ai.nearestTo(
          this.players.filter((q) => q.team === pl.team && q.role !== 'keeper'), this.ball);
        if (nearest === pl) {
          pl.target = { x: this.ball.x, y: this.ball.y };
        } else {
          pl.target = SLH.ai.runTarget(pl.sprite, this.ball, attackX, this.cfg.PITCH, this.rng);
        }
      } else {
        // Defending: nearest presses, the other holds shape.
        const defenders = this.players.filter((q) => q.team === pl.team && q.role !== 'keeper');
        const presser = SLH.ai.nearestTo(defenders, this.ball);
        if (presser === pl) pl.target = { x: this.ball.x, y: this.ball.y };
        else pl.target = SLH.ai.supportPosition(pl.sprite, this.ball, ownX, this.cfg.PITCH);
      }
    }
  }

  moveAi(dt) {
    for (const pl of this.players) {
      if (pl === this.controlled || pl.role === 'keeper' || !pl.target) continue;
      const dx = pl.target.x - pl.sprite.x;
      const dy = pl.target.y - pl.sprite.y;
      const d = Math.hypot(dx, dy);
      if (d < 8) { pl.sprite.body.setVelocity(0, 0); continue; }
      const pressing = pl.team !== this.lastTouchTeam && d < 400;
      const sprint = pressing && pl.stamina.value > 40;
      const speed = this.cfg.AI_SPEED * SLH.stamina.speedFactor(pl.stamina) * (sprint ? 1.25 : 1);
      const boost = timeNow(this) < pl.recvBoostUntil ? 1.35 : 1;
      pl.sprite.body.setVelocity((dx / d) * speed * boost, (dy / d) * speed * boost);
      pl.facing = { x: dx / d, y: dy / d };
      pl.sprite.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
      SLH.stamina.updateStamina(pl.stamina, dt, { sprinting: sprint, moving: true }, this.cfg.STAMINA);
    }
  }

  moveKeepers(dt) {
    const p = this.cfg.PITCH;
    for (const keeper of [this.homeKeeper, this.awayKeeper]) {
      const side = keeper === this.homeKeeper ? 'left' : 'right';
      const t = SLH.ai.keeperTarget(keeper.sprite, this.ball, p, side);
      const dx = t.x - keeper.sprite.x;
      const dy = t.y - keeper.sprite.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) { keeper.sprite.body.setVelocity(0, 0); continue; }
      keeper.sprite.body.setVelocity((dx / d) * this.cfg.KEEPER_SPEED, (dy / d) * this.cfg.KEEPER_SPEED);
    }
  }

  keeperSaveCheck() {
    if (this.saveCooldown > 0 || this.celebrating) return;
    const p = this.cfg.PITCH;
    const cy = (p.top + p.bottom) / 2;
    const vx = this.ball.body.velocity.x;
    const vy = this.ball.body.velocity.y;
    const speed = Math.hypot(vx, vy);
    if (speed < 200) return;
    // Ball heading for the left goal (home keeper) or the right goal.
    const checks = [
      { line: p.left, dir: -1, keeper: this.homeKeeper },
      { line: p.right, dir: 1, keeper: this.awayKeeper },
    ];
    for (const chk of checks) {
      if (Math.sign(vx) !== chk.dir || Math.abs(this.ball.x - chk.line) > 200) continue;
      const t = (chk.line - this.ball.x) / (vx || 0.001);
      if (t < 0 || t > 1) continue;
      const crossY = this.ball.y + vy * t;
      if (Math.abs(crossY - cy) >= this.cfg.GOAL_HALF) continue;
      const reach = speed < 560 ? 75 : 32;
      if (Math.abs(crossY - chk.keeper.sprite.y) > reach) continue;
      // Saved.
      this.ball.body.setVelocity(-vx * 0.45, vy * 0.5 + this.rng.range(-140, 140));
      this.saveCooldown = 0.9;
      this.excitement = Math.max(this.excitement, 0.35);
      this.audio.gasp();
      this.feel.addTrauma(0.4);
      this.setComment('Saved! The keeper gets a hand to it.');
      return;
    }
  }

  drawBallFx() {
    const b = this.ball;
    this.shadowGfx.clear();
    const shScale = Math.max(0.3, 1 - this.ballZ / 90);
    this.shadowGfx.fillStyle(0x000000, 0.3 * shScale);
    this.shadowGfx.fillEllipse(b.x, b.y + 8, 22 * shScale, 8 * shScale);
    // The rise reads through scale (the ball grows) and the shrinking shadow.
    const s = 1 + this.ballZ / 160;
    b.setScale(s);
    // Trail when the ball is moving fast.
    const speed = b.body.velocity.length();
    this.trailGfx.clear();
    if (speed > 300) {
      this.trail.unshift({ x: b.x, y: b.y });
      if (this.trail.length > 12) this.trail.pop();
      for (let i = 1; i < this.trail.length; i += 1) {
        const a = this.trail[i - 1];
        const c = this.trail[i];
        this.trailGfx.lineStyle(4, 0xffffff, 0.7 * (1 - i / this.trail.length));
        this.trailGfx.lineBetween(a.x, a.y, c.x, c.y);
      }
    } else if (this.trail.length) {
      this.trail = [];
    }
    // Charge meter over the shooter.
    this.chargeGfx.clear();
    if (this.charging && this.carrier() === this.controlled) {
      const c = this.controlled.sprite;
      this.chargeGfx.fillStyle(0x111111, 0.8);
      this.chargeGfx.fillRect(c.x - 22, c.y - 34, 44, 7);
      this.chargeGfx.fillStyle(0xffd600, 1);
      this.chargeGfx.fillRect(c.x - 21, c.y - 33, 42 * this.charge, 5);
    }
  }

  drawStaminaBars() {
    const g = this.staminaGfx;
    g.clear();
    for (const pl of this.players) {
      if (pl.role === 'keeper') continue;
      const s = pl.sprite;
      const v = pl.stamina.value / 100;
      g.fillStyle(0x111111, 0.75);
      g.fillRect(s.x - 16, s.y + 20, 32, 5);
      g.fillStyle(v < 0.25 ? 0xef5350 : 0x66bb6a, 1);
      g.fillRect(s.x - 15, s.y + 21, 30 * v, 3);
    }
  }

  drawRing() {
    const g = this.ringGfx;
    g.clear();
    if (!this.controlled) return;
    const s = this.controlled.sprite;
    g.lineStyle(3, 0xffd600, 0.95);
    g.strokeCircle(s.x, s.y, 24);
    // Aim arrow: where the controlled player is facing.
    const f = this.controlled.facing;
    const ax = s.x + f.x * 34;
    const ay = s.y + f.y * 34;
    g.lineStyle(4, 0xffd600, 0.95);
    g.lineBetween(s.x + f.x * 24, s.y + f.y * 24, ax, ay);
    const px = -f.y;
    const py = f.x;
    g.lineBetween(ax, ay, ax - f.x * 10 + px * 6, ay - f.y * 10 + py * 6);
    g.lineBetween(ax, ay, ax - f.x * 10 - px * 6, ay - f.y * 10 - py * 6);
  }

  togglePause() {
    if (!this.paused) {
      this.paused = true;
      this.physics.world.pause();
      this.pauseOverlay = this.add.container(640, 360).setDepth(60);
      const dim = this.add.rectangle(0, 0, 1280, 720, 0x111111, 0.7);
      const title = this.add.text(0, -110, 'PAUSED', { fontSize: '48px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
      this.pauseOverlay.add([dim, title]);
      const btn = (y, label, cb) => {
        const bg = this.add.rectangle(0, y, 280, 54, 0x1b5e20).setStrokeStyle(2, 0xffffff);
        const text = this.add.text(0, y, label, { fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);
        const zone = this.add.zone(0, y, 280, 54).setInteractive({ useHandCursor: true });
        zone.on('pointerover', () => bg.setFillStyle(0x2e7d32));
        zone.on('pointerout', () => bg.setFillStyle(0x1b5e20));
        zone.on('pointerdown', () => { this.audio.click(); cb(); });
        this.pauseOverlay.add([bg, text, zone]);
      };
      btn(-30, 'RESUME', () => this.togglePause());
      btn(40, 'RESTART MATCH', () => {
        this.pauseOverlay.destroy();
        this.paused = false;
        this.physics.world.resume();
        this.scene.restart({});
      });
      btn(110, 'QUIT TO TITLE', () => {
        this.scene.stop('hud');
        this.scene.start('title');
      });
    } else {
      this.paused = false;
      if (this.pauseOverlay) this.pauseOverlay.destroy();
      this.physics.world.resume();
    }
  }

  // ---- staged shots -------------------------------------------------------

  applyStaged(st) {
    this.match.home = st.score.home;
    this.match.away = st.score.away;
    this.match.clock = st.clock;
    this.syncRegistry();
    this.setComment(st.comment || '');
    if (st.ball) {
      this.ball.body.reset(st.ball.x, st.ball.y);
      this.ball.body.setVelocity(st.ball.vx || 0, st.ball.vy || 0);
    }
    if (st.carrier) {
      this.home10.sprite.body.reset(st.carrier.x, st.carrier.y);
      this.controlled = this.home10;
    }
    if (st.passTarget) {
      // A frozen pass in flight: pre-fill the trail along its path.
      const from = { x: st.carrier.x, y: st.carrier.y };
      const to = st.passTarget;
      this.trail = [];
      for (let i = 0; i < 12; i += 1) {
        const t = i / 11;
        this.trail.push({ x: from.x + (to.x - from.x) * t * 0.7, y: from.y + (to.y - from.y) * t * 0.7 });
      }
      this.home7.sprite.body.reset(to.x, to.y);
      this.drawBallFx();
    }
    if (st.keeperAway) {
      this.awayKeeper.sprite.body.reset(st.keeperAway.x, st.keeperAway.y);
    }
    if (st.goal) {
      this.excitement = 1;
      const scorer = this.players.find((q) => q.team === st.goal.team && q.name === st.goal.name) || this.home10;
      this.match.home = st.score.home;
      this.match.away = st.score.away;
      this.syncRegistry();
      // A banner that stays up for the screenshot (the live banner fades).
      this.add.text(640, 300, 'GOAL!', {
        fontSize: '84px', fontStyle: 'bold', color: '#ffffff', stroke: '#111111', strokeThickness: 10,
      }).setOrigin(0.5).setDepth(50);
      this.add.text(640, 360, 'No. 10 scores for the Mudlarks', {
        fontSize: '30px', color: '#ffffff', stroke: '#111111', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(50);
      // Static confetti scattered over the goal.
      const cols = [0xe53935, 0xffffff, 0xffd600];
      for (let i = 0; i < 40; i += 1) {
        this.add.rectangle(
          this.rng.range(1020, 1260), this.rng.range(180, 560), 8, 5,
          this.rng.pick(cols)).setDepth(49).setAngle(this.rng.range(0, 360));
      }
      this.audio.cheer();
    }
    // Draw the controlled-player ring, stamina bars and ball FX once for the
    // staged frame (update() returns early for staged shots, so they would
    // otherwise never appear in screenshots).
    this.drawBallFx();
    this.drawStaminaBars();
    this.drawRing();
    // Hold one fixed frame for the screenshot.
    this.physics.world.pause();
  }
}

function timeNow(scene) {
  return scene.time.now;
}

SLH.scenes = SLH.scenes || {};
SLH.scenes.PlayScene = PlayScene;

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.scenes;
