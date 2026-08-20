/* ============================================================
 * Bob the Bull — game.js
 * Core engine: fixed 60 Hz simulation, physics, entities,
 * bubble trap/pop mechanics, scoring, rounds, HUD.
 * ============================================================ */
'use strict';

const PHYS = {
  GRAV: 0.42,
  HOLD_GRAV: 0.17,   // reduced gravity while holding jump (floatier)
  MAX_FALL: 8,
  WALK: 2.1,
  JUMP_V: -10.2,
};

const BUBBLE_CFG = {
  MAX: 4,
  R: 8,
  FLY_SPEED: 3.0,
  FLY_TIME: 14,
  LIFT: -0.85,
  LIFETIME: 320,
  TRAP_R: 12,
};

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = LEVELS.W;
    this.H = LEVELS.H;

    this.state = 'idle';          // idle | intro | play | clear | rain | death | over
    this.stateT = 0;
    this.frame = 0;

    this.score = 0;
    this.hi = this.loadHi();
    this.lives = 3;
    this.round = 0;
    this.timer = 100;             // seconds remaining
    this.timerF = 0;              // frames within current second
    this.warned = false;

    this.player = null;
    this.enemies = [];
    this.bubbles = [];
    this.fruits = [];
    this.particles = [];
    this.floaters = [];

    this.platforms = [];
    this.spawnPoints = [];

    this.shake = 0;
    this.chain = 0;
    this.chainT = 0;
    this.bonus = 0;
    this.rainLeft = 0;
    this.rainCd = 0;

    this.input = { left: false, right: false, jump: false, blow: false };
    this.lastTimeWarn = -1;

    this.roundBanner = '';
  }

  /* ---------------- persistence ---------------- */
  loadHi() {
    try { return +(localStorage.getItem('bobbull_hi') || 0); }
    catch (e) { return 0; }
  }
  saveHi() {
    try { localStorage.setItem('bobbull_hi', String(this.hi)); } catch (e) {}
  }

  /* ---------------- flow ---------------- */
  start() {
    this.score = 0;
    this.lives = 3;
    this.chain = 0;
    this.startRound(1);
  }

  startRound(n) {
    this.round = n;
    this.platforms = LEVELS.platformsFor(n);
    this.spawnPoints = LEVELS.spawnPointsFor(n);
    this.enemies = [];
    this.bubbles = [];
    this.fruits = [];
    this.particles = [];
    this.floaters = [];
    this.chain = 0;
    this.chainT = 0;
    this.timer = Math.max(60, 100 - (n - 1) * 3);
    this.timerF = 0;
    this.warned = false;
    this.shake = 0;

    const p = {
      x: 40, y: LEVELS.H - 48 - 34, w: 26, h: 34,
      vx: 0, vy: 0, facing: 1,
      onGround: false, walkT: 0, t: 0,
      blowing: false, blowCd: 0,
      invuln: 0, dead: false, deadT: 0,
      jumpHeld: false,
    };
    this.player = p;

    this.spawnEnemies(n);

    this.state = 'intro';
    this.stateT = 105;
    this.roundBanner = 'ROUND ' + n;
  }

  spawnEnemies(round) {
    const count = Math.min(3 + round + Math.floor(round / 2), 12);
    const avail = ENEMY_ORDER.filter(t => ENEMY_TYPES[t].round <= round);
    const pool = [];
    for (const t of avail) {
      const weight = t === 'bee' ? 2 : t === 'pig' ? 3 : t === 'cactus' ? 3 : 5;
      for (let i = 0; i < weight; i++) pool.push(t);
    }
    const speedScale = 1 + Math.min(round, 12) * 0.035;
    const pts = [...this.spawnPoints];
    // shuffle
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    const bees = [];
    for (let i = 0; i < count; i++) {
      let type = pool[Math.floor(Math.random() * pool.length)];
      if (type === 'bee' && bees.length >= 2) type = 'chicken';
      if (type === 'bee') bees.push(type);
      const T = ENEMY_TYPES[type];
      const pt = pts[i % pts.length];
      this.enemies.push({
        type, x: pt.x - T.w / 2, y: pt.y - T.h / 2, w: T.w, h: T.h,
        vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1,
        speed: T.speed * speedScale * (0.85 + Math.random() * 0.3),
        onGround: false, walkT: Math.random() * 10, t: 0, phase: Math.random() * Math.PI * 2,
        state: 'enter', enterT: 80 + Math.floor(Math.random() * 40),
        stunT: 0, baseY: pt.y,
      });
    }
  }

  /* ---------------- scoring ---------------- */
  addScore(n, x, y, color) {
    this.score += n;
    if (x !== undefined) this.addFloater('+' + n, x, y, color || '#fff');
  }

  addFloater(text, x, y, color) {
    this.floaters.push({ text, x, y, color, t: 0, life: 70 });
  }

  burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = spd * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1,
        life: 30 + Math.random() * 25, maxLife: 55,
        color, size: 1.6 + Math.random() * 2.6,
      });
    }
  }

  /* ---------------- main step ---------------- */
  update() {
    this.frame++;
    const st = this.state;

    // always advance particles / floaters / shake
    this.updateFx();

    if (st === 'intro') {
      this.updatePlayer();
      this.updateBubbles();
      if (--this.stateT <= 0) this.state = 'play';
    } else if (st === 'play') {
      this.updatePlayer();
      this.updateBubbles();
      this.updateEnemies();
      this.checkCollisions();
      this.updateTimer();
      if (!this.player.dead && this.enemies.length === 0) {
        this.state = 'clear';
        this.stateT = 130;
        this.bonus = 500 + 100 * this.round;
        AudioSys.sfx.clear();
        this.addFloater('ROUND CLEAR!', this.W / 2, 180, '#ffd23f');
        this.addFloater('BONUS ' + this.bonus, this.W / 2, 215, '#7ee06a');
      }
    } else if (st === 'clear') {
      this.updatePlayer();
      if (--this.stateT <= 0) {
        this.state = 'rain';
        this.stateT = 60 * 8;
        this.rainLeft = Math.min(6 + this.round * 2, 20);
        this.rainCd = 0;
      }
    } else if (st === 'rain') {
      this.updatePlayer();
      this.updateFruits();
      this.rainCd--;
      if (this.rainLeft > 0 && this.rainCd <= 0) {
        this.spawnFruit();
        this.rainLeft--;
        this.rainCd = 20;
      }
      if (--this.stateT <= 0) {
        this.startRound(this.round + 1);
      }
    } else if (st === 'death') {
      if (--this.stateT <= 0) {
        if (this.lives <= 0) {
          this.state = 'over';
          this.bonus = 0;
          if (this.score > this.hi) { this.hi = this.score; this.saveHi(); }
        } else {
          this.startRound(this.round);
        }
      }
    }
  }

  updateFx() {
    if (this.shake > 0) this.shake -= 0.8;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pa = this.particles[i];
      pa.x += pa.vx; pa.y += pa.vy;
      pa.vy += 0.12;
      pa.life--;
      if (pa.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t++;
      f.y -= 0.6;
      if (f.t > f.life) this.floaters.splice(i, 1);
    }
    if (this.chainT > 0) this.chainT--;
    else this.chain = 0;
  }

  /* ---------------- player ---------------- */
  updatePlayer() {
    const p = this.player;
    if (!p) return;
    if (p.dead) { p.deadT--; if (p.deadT <= 0) { this.state = 'death'; this.stateT = 80; } return; }
    p.t++;
    if (p.invuln > 0) p.invuln--;

    const inp = this.input;
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    p.vx = dir * PHYS.WALK;
    if (dir !== 0) { p.facing = dir; p.walkT += 0.24; }

    // jump (edge-triggered)
    if (inp.jump) {
      if (!p.jumpHeld) {
        p.jumpHeld = true;
        if (p.onGround) {
          p.vy = PHYS.JUMP_V;
          p.onGround = false;
          AudioSys.sfx.jump();
          this.burst(p.x + p.w / 2, p.y + p.h, '#d8c9a8', 5, 1.2);
        }
      }
    } else {
      p.jumpHeld = false;
    }

    // gravity
    const g = (p.jumpHeld && p.vy < 0) ? PHYS.HOLD_GRAV : PHYS.GRAV;
    p.vy = Math.min(p.vy + g, PHYS.MAX_FALL);
    p.x += p.vx;
    p.y += p.vy;

    // horizontal wrap (classic Bubble Bobble)
    if (p.x + p.w < 0) p.x = this.W;
    else if (p.x > this.W) p.x = -p.w;

    // one-way platform landing
    p.onGround = false;
    if (p.vy >= 0) {
      const feet = p.y + p.h;
      const prevFeet = feet - p.vy;
      for (const pl of this.platforms) {
        if (p.x + p.w > pl.x + 2 && p.x < pl.x + pl.w - 2 &&
            prevFeet <= pl.y + 8 && feet >= pl.y && feet <= pl.y + pl.h + 10) {
          p.y = pl.y - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    // blowing
    p.blowCd--;
    if (inp.blow && p.blowCd <= 0) {
      if (this.bubbles.length < BUBBLE_CFG.MAX) {
        this.bubbles.push({
          x: p.x + p.w / 2 + p.facing * 16, y: p.y + 14,
          vx: p.facing * BUBBLE_CFG.FLY_SPEED, vy: -0.4,
          r: BUBBLE_CFG.R, phase: Math.random() * Math.PI * 2, t: 0,
          state: 'fly', life: 0, trapped: null,
        });
        p.blowCd = 15;
        AudioSys.sfx.blow();
      } else {
        p.blowCd = 5;
      }
    }
    p.blowing = inp.blow && p.blowCd > 8;
  }

  /* ---------------- bubbles ---------------- */
  updateBubbles() {
    const p = this.player;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t++;
      b.life++;
      if (b.state === 'fly') {
        b.x += b.vx;
        b.y += b.vy;
        if (b.t > BUBBLE_CFG.FLY_TIME) b.state = 'rise';
      } else {
        b.x += Math.sin(b.t * 0.08 + b.phase) * 0.35;
        b.y += BUBBLE_CFG.LIFT;
        if (b.trapped) {
          b.trapped.x = b.x - b.trapped.w / 2;
          b.trapped.y = b.y - b.trapped.h / 2;
        }
      }
      // wrap horizontally
      if (b.x < -30) b.x = this.W + 30;
      else if (b.x > this.W + 30) b.x = -30;

      // trapped bubble reached top → pops, enemy falls back
      if (b.trapped && b.y - b.r <= 4) {
        const e = b.trapped;
        e.state = 'stunned';
        e.stunT = 160;
        e.vy = 0;
        e.x = b.x - e.w / 2;
        e.y = b.y - e.h / 2;
        b.trapped = null;
        this.popBubble(i, false);
        this.addFloater('ESCAPED!', b.x, 30, '#ffb0a0');
        continue;
      }
      // empty bubble expires
      if (!b.trapped && b.life > BUBBLE_CFG.LIFETIME) {
        this.popBubble(i, false);
        continue;
      }
    }
  }

  popBubble(idx, byPlayer) {
    const b = this.bubbles[idx];
    if (!b) return;
    if (b.trapped) {
      const e = b.trapped;
      if (byPlayer) {
        // chain scoring
        if (this.chainT > 0) this.chain++;
        else this.chain = 1;
        this.chainT = 120;
        const pts = 100 * Math.pow(2, Math.min(this.chain, 7) - 1);
        this.addScore(pts, b.x, b.y - 10, '#ffe27a');
        if (this.chain > 1) this.addFloater('CHAIN x' + this.chain + '!', b.x, b.y - 34, '#ff9a5c');
        this.burst(b.x, b.y, '#9fd8ff', 14, 2.6);
        this.burst(b.x, b.y, '#ffe27a', 8, 1.8);
        AudioSys.sfx.pop();
        AudioSys.sfx.chain(this.chain);
        this.shake = Math.min(this.shake + 2, 8);
        const ei = this.enemies.indexOf(e);
        if (ei >= 0) this.enemies.splice(ei, 1);
      } else {
        // popped at top: enemy falls back
        e.state = 'stunned';
        e.stunT = 160;
        e.vy = 0;
        e.x = b.x - e.w / 2;
        e.y = b.y - e.h / 2;
        this.burst(b.x, b.y, '#9fd8ff', 8, 1.6);
        AudioSys.sfx.pop();
      }
    } else {
      this.burst(b.x, b.y, '#cfeaff', 6, 1.4);
      AudioSys.sfx.pop();
    }
    this.bubbles.splice(idx, 1);
  }

  /* ---------------- enemies ---------------- */
  updateEnemies() {
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.state === 'trapped') continue; // position driven by bubble
      e.t++;
      const T = ENEMY_TYPES[e.type];

      if (e.state === 'enter') {
        e.enterT--;
        if (e.enterT <= 0) e.state = 'wander';
        continue;
      }

      if (e.state === 'wander') {
        if (T.flying) {
          e.x += e.dir * e.speed;
          // drift toward the player's altitude a touch, keep in screen
          const target = Math.max(70, Math.min(this.H - 130, p.y - 30));
          e.baseY += Math.max(-0.4, Math.min(0.4, target - e.baseY));
          e.y = Math.max(12, Math.min(this.H - 90, e.baseY + Math.sin(e.t * 0.03 + e.phase) * 38));
          if (e.t % 300 === 0) e.dir *= -1;
        } else {
          e.walkT += 0.16 * e.speed;
          e.x += e.dir * e.speed;
          e.vy = Math.min(e.vy + PHYS.GRAV, PHYS.MAX_FALL);
          e.y += e.vy;
          if (Math.random() < T.jumpChance && e.onGround) {
            e.vy = T.jump;
            e.onGround = false;
          }
          e.onGround = false;
          if (e.vy >= 0) {
            const feet = e.y + e.h;
            const prevFeet = feet - e.vy;
            for (const pl of this.platforms) {
              if (e.x + e.w > pl.x + 1 && e.x < pl.x + pl.w - 1 &&
                  prevFeet <= pl.y + 8 && feet >= pl.y && feet <= pl.y + pl.h + 10) {
                e.y = pl.y - e.h;
                e.vy = 0;
                e.onGround = true;
                break;
              }
            }
          }
          // turn at platform edges
          if (e.onGround && Math.random() < 0.12) {
            const aheadX = e.dir > 0 ? e.x + e.w + 6 : e.x - 6;
            if (!this.platformAt(aheadX, e.y + e.h + 4)) e.dir *= -1;
          }
        }
      } else if (e.state === 'stunned' || e.state === 'falling') {
        e.vy = Math.min(e.vy + PHYS.GRAV, PHYS.MAX_FALL);
        e.y += e.vy;
        if (e.vy >= 0) {
          const feet = e.y + e.h;
          const prevFeet = feet - e.vy;
          for (const pl of this.platforms) {
            if (e.x + e.w > pl.x + 1 && e.x < pl.x + pl.w - 1 &&
                prevFeet <= pl.y + 8 && feet >= pl.y && feet <= pl.y + pl.h + 10) {
              e.y = pl.y - e.h;
              e.vy = 0;
              e.onGround = true;
              if (e.state === 'falling') e.state = 'stunned';
              break;
            }
          }
        }
        if (e.state === 'stunned') {
          e.stunT--;
          if (e.stunT <= 0) e.state = 'wander';
        }
      }

      // horizontal wrap
      if (e.x + e.w < 0) e.x = this.W;
      else if (e.x > this.W) e.x = -e.w;

      // fell off the bottom → gone for good (counts as cleared)
      if (e.y > this.H + 60) {
        this.enemies.splice(i, 1);
      }
    }
  }

  platformAt(x, y) {
    for (const pl of this.platforms) {
      if (x >= pl.x - 4 && x <= pl.x + pl.w + 4 && y >= pl.y - 2 && y <= pl.y + 4) return pl;
    }
    return null;
  }

  /* ---------------- collisions ---------------- */
  checkCollisions() {
    const p = this.player;
    if (!p || p.dead) return;

    // 1) bubbles trap enemies
    for (const b of this.bubbles) {
      if (b.trapped) continue;
      for (const e of this.enemies) {
        if (e.state !== 'wander') continue;
        const dx = (b.x) - (e.x + e.w / 2);
        const dy = (b.y) - (e.y + e.h / 2);
        const rr = b.r + Math.max(e.w, e.h) / 2 - 3;
        if (dx * dx + dy * dy < rr * rr) {
          e.state = 'trapped';
          b.trapped = e;
          b.state = 'rise';
          b.r = BUBBLE_CFG.TRAP_R;
          b.vy = BUBBLE_CFG.LIFT;
          AudioSys.sfx.trap();
          this.burst(b.x, b.y, '#9fd8ff', 10, 2);
          break;
        }
      }
    }

    // 2) player pops bubbles (empty or trapped)
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const dx = px - b.x, dy = py - b.y;
      if (dx * dx + dy * dy < (b.r + 10) * (b.r + 10)) {
        this.popBubble(i, true);
      }
    }

    // 3) enemies hurt the player
    for (const e of this.enemies) {
      if (e.state !== 'wander') continue;
      if (this.overlap(e, p)) {
        this.playerDie();
        return;
      }
    }
  }

  updateTimer() {
    if (this.player.dead) return;
    this.timerF++;
    if (this.timerF >= 60) {
      this.timerF = 0;
      this.timer--;
      if (this.timer <= 10 && this.timer > 0 && this.timer !== this.lastTimeWarn) {
        AudioSys.sfx.timeWarn();
        this.lastTimeWarn = this.timer;
      }
      if (this.timer <= 0) this.playerDie();
    }
  }

  playerDie() {
    const p = this.player;
    if (!p || p.dead) return;
    p.dead = true;
    p.deadT = 90;
    this.lives--;
    this.shake = 10;
    this.burst(p.x + p.w / 2, p.y + p.h / 2, '#ff9a5c', 20, 3);
    AudioSys.sfx.death();
  }

  overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------------- fruit rain ---------------- */
  spawnFruit() {
    const type = FRUIT_NAMES[Math.floor(Math.random() * FRUIT_NAMES.length)];
    this.fruits.push({
      type,
      x: 40 + Math.random() * (this.W - 80),
      y: -20,
      vy: 0.6,
      r: 8,
      t: Math.random() * 10,
      life: 0,
      onGround: false,
    });
  }

  updateFruits() {
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      f.t++;
      f.life++;
      f.vy = Math.min(f.vy + PHYS.GRAV, 3.5);
      f.y += f.vy;
      if (f.vy >= 0) {
        for (const pl of this.platforms) {
          if (f.x > pl.x && f.x < pl.x + pl.w &&
              f.y >= pl.y && f.y <= pl.y + 14) {
            f.y = pl.y - 6;
            f.vy = 0;
            f.onGround = true;
            break;
          }
        }
      }
      // collect
      const p = this.player;
      const dx = f.x - (p.x + p.w / 2), dy = f.y - (p.y + p.h / 2);
      if (dx * dx + dy * dy < (f.r + 14) * (f.r + 14)) {
        this.addScore(FRUITS[f.type], f.x, f.y - 8, '#ff9ad5');
        this.burst(f.x, f.y, '#ffd23f', 8, 2);
        AudioSys.sfx.fruit(FRUITS[f.type]);
        this.fruits.splice(i, 1);
        continue;
      }
      if (f.life > 60 * 9 || f.y > this.H + 40) this.fruits.splice(i, 1);
    }
  }

  /* ================= DRAW ================= */
  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    Sprite.drawBackground(ctx, this.frame);

    for (const pl of this.platforms) Sprite.drawPlatform(ctx, pl);
    for (const f of this.fruits) Sprite.drawFruit(ctx, f);
    for (const b of this.bubbles) Sprite.drawBubble(ctx, b);
    for (const e of this.enemies) {
      if (e.state === 'trapped') continue;
      const blink = e.state === 'enter' && (Math.floor(e.t / 6) % 2 === 0);
      if (blink) continue;
      Sprite.drawEnemy(ctx, e);
    }
    if (this.player) Sprite.drawBob(ctx, this.player);

    // particles
    for (const pa of this.particles) {
      ctx.globalAlpha = Math.max(0, pa.life / pa.maxLife);
      ctx.fillStyle = pa.color;
      ctx.beginPath();
      ctx.arc(pa.x, pa.y, pa.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floaters
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(20,10,30,0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    this.drawHUD(ctx);

    // state banners
    if (this.state === 'intro') {
      this.drawBanner(ctx, this.roundBanner, 'READY...');
    } else if (this.state === 'clear') {
      this.drawBanner(ctx, 'ROUND CLEAR!', 'BONUS ' + this.bonus);
    }

    ctx.restore();
  }

  drawBanner(ctx, title, sub) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px "Courier New", monospace';
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = 'rgba(30,10,40,0.9)';
    ctx.lineWidth = 8;
    ctx.strokeText(title, this.W / 2, 160);
    ctx.fillText(title, this.W / 2, 160);
    if (sub) {
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillStyle = '#fff';
      ctx.lineWidth = 5;
      ctx.strokeText(sub, this.W / 2, 196);
      ctx.fillText(sub, this.W / 2, 196);
    }
    ctx.restore();
  }

  drawHUD(ctx) {
    const pad = 12;
    ctx.save();
    ctx.textBaseline = 'top';

    // score
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = 'rgba(255,210,63,0.9)';
    ctx.fillText('SCORE', pad, pad);
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(20,10,30,0.7)';
    ctx.lineWidth = 4;
    const scoreStr = String(this.score).padStart(7, '0');
    ctx.strokeText(scoreStr, pad, pad + 18);
    ctx.fillText(scoreStr, pad, pad + 18);

    // round
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#cfeaff';
    ctx.strokeText('R ' + String(this.round).padStart(2, '0'), pad, pad + 46);
    ctx.fillText('R ' + String(this.round).padStart(2, '0'), pad, pad + 46);

    // lives (mini bull heads)
    for (let i = 0; i < Math.max(0, this.lives); i++) {
      Sprite.drawBullHead(ctx, pad + 14 + i * 26, pad + 62, 0.85);
    }

    // hi score (top centre)
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#ff9ad5';
    ctx.fillText('BEST', this.W / 2, pad);
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillStyle = '#ffe9b0';
    ctx.strokeStyle = 'rgba(20,10,30,0.7)';
    ctx.lineWidth = 4;
    const hiStr = String(Math.max(this.hi, this.score)).padStart(7, '0');
    ctx.strokeText(hiStr, this.W / 2, pad + 16);
    ctx.fillText(hiStr, this.W / 2, pad + 16);

    // timer (top right)
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#cfeaff';
    ctx.fillText('TIME', this.W - pad, pad);
    const tcol = this.timer <= 10 ? '#ff5c5c' : this.timer <= 30 ? '#ffd23f' : '#7ee06a';
    const flash = this.timer <= 10 && Math.floor(this.frame / 12) % 2 === 0;
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillStyle = flash ? '#fff' : tcol;
    const tStr = String(Math.max(0, this.timer)).padStart(3, '0');
    ctx.strokeText(tStr, this.W - pad, pad + 18);
    ctx.fillText(tStr, this.W - pad, pad + 18);

    // chain meter
    if (this.chain > 1 && this.chainT > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.fillStyle = '#ff9a5c';
      ctx.fillText('CHAIN x' + this.chain, this.W / 2, 34);
    }

    ctx.restore();
  }
}
