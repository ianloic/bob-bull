/* ============================================================
 * Bob the Bull — levels.js
 * Platform layouts, enemy type table, fruit definitions.
 * Screen: 800x600. Ground is always the full-width base at y=552.
 * ============================================================ */
'use strict';

const LEVELS = {
  W: 800, H: 600,

  /* One-way platforms. {x, y, w, h, type} */
  layouts: [
    // L1 — haybale starter farm
    [
      { x: 40, y: 440, w: 150, h: 22, type: 'hay' },
      { x: 300, y: 440, w: 150, h: 22, type: 'hay' },
      { x: 570, y: 440, w: 150, h: 22, type: 'hay' },
      { x: 180, y: 330, w: 140, h: 18, type: 'wood' },
      { x: 470, y: 330, w: 140, h: 18, type: 'wood' },
      { x: 330, y: 215, w: 130, h: 18, type: 'wood' },
      { x: 30, y: 210, w: 110, h: 16, type: 'stone' },
      { x: 620, y: 140, w: 120, h: 16, type: 'stone' },
    ],
    // L2 — spread out farmyard
    [
      { x: 0, y: 460, w: 140, h: 20, type: 'hay' },
      { x: 240, y: 480, w: 120, h: 20, type: 'hay' },
      { x: 440, y: 440, w: 160, h: 22, type: 'hay' },
      { x: 660, y: 470, w: 140, h: 20, type: 'hay' },
      { x: 120, y: 340, w: 140, h: 18, type: 'wood' },
      { x: 480, y: 340, w: 150, h: 18, type: 'wood' },
      { x: 300, y: 220, w: 130, h: 16, type: 'wood' },
      { x: 610, y: 230, w: 120, h: 16, type: 'wood' },
      { x: 80, y: 110, w: 120, h: 16, type: 'stone' },
      { x: 430, y: 100, w: 110, h: 16, type: 'stone' },
    ],
    // L3 — towers
    [
      { x: 30, y: 430, w: 130, h: 22, type: 'hay' },
      { x: 300, y: 410, w: 140, h: 22, type: 'hay' },
      { x: 590, y: 430, w: 140, h: 22, type: 'hay' },
      { x: 120, y: 300, w: 120, h: 18, type: 'wood' },
      { x: 420, y: 290, w: 120, h: 18, type: 'wood' },
      { x: 680, y: 320, w: 110, h: 18, type: 'wood' },
      { x: 230, y: 180, w: 120, h: 16, type: 'stone' },
      { x: 520, y: 170, w: 120, h: 16, type: 'stone' },
      { x: 370, y: 70, w: 100, h: 14, type: 'stone' },
    ],
    // L4 — long bridges
    [
      { x: 60, y: 470, w: 300, h: 20, type: 'wood' },
      { x: 520, y: 470, w: 220, h: 20, type: 'wood' },
      { x: 160, y: 340, w: 180, h: 18, type: 'wood' },
      { x: 520, y: 350, w: 180, h: 18, type: 'wood' },
      { x: 340, y: 230, w: 140, h: 16, type: 'hay' },
      { x: 60, y: 150, w: 130, h: 16, type: 'stone' },
      { x: 560, y: 160, w: 130, h: 16, type: 'stone' },
      { x: 330, y: 90, w: 120, h: 14, type: 'stone' },
    ],
    // L5 — crowded
    [
      { x: 20, y: 440, w: 120, h: 22, type: 'hay' },
      { x: 230, y: 430, w: 120, h: 22, type: 'hay' },
      { x: 460, y: 440, w: 120, h: 22, type: 'hay' },
      { x: 670, y: 430, w: 120, h: 22, type: 'hay' },
      { x: 90, y: 310, w: 150, h: 18, type: 'wood' },
      { x: 380, y: 320, w: 150, h: 18, type: 'wood' },
      { x: 610, y: 300, w: 130, h: 18, type: 'wood' },
      { x: 200, y: 190, w: 130, h: 16, type: 'stone' },
      { x: 520, y: 190, w: 130, h: 16, type: 'stone' },
      { x: 360, y: 80, w: 120, h: 14, type: 'stone' },
    ],
    // L6 — chaos
    [
      { x: 30, y: 455, w: 140, h: 22, type: 'hay' },
      { x: 330, y: 465, w: 150, h: 22, type: 'hay' },
      { x: 630, y: 450, w: 140, h: 22, type: 'hay' },
      { x: 150, y: 340, w: 110, h: 18, type: 'wood' },
      { x: 450, y: 335, w: 110, h: 18, type: 'wood' },
      { x: 40, y: 230, w: 120, h: 16, type: 'stone' },
      { x: 330, y: 240, w: 110, h: 16, type: 'hay' },
      { x: 600, y: 220, w: 120, h: 16, type: 'stone' },
      { x: 180, y: 110, w: 110, h: 14, type: 'stone' },
      { x: 500, y: 100, w: 110, h: 14, type: 'stone' },
      { x: 360, y: 30, w: 90, h: 12, type: 'stone' },
    ],
  ],

  ground() {
    return [{ x: 0, y: LEVELS.H - 48, w: LEVELS.W, h: 48, type: 'ground' }];
  },

  /* Ground + chosen layout (mirrored on even rounds for variety) */
  platformsFor(round) {
    const base = this.layouts[(round - 1) % this.layouts.length];
    const mirror = round % 2 === 0;
    const plats = base.map(p => mirror
      ? { x: LEVELS.W - p.x - p.w, y: p.y, w: p.w, h: p.h, type: p.type }
      : { ...p });
    return this.ground().concat(plats);
  },

  /* Candidate spawn points: top screen corners + ends of platforms in upper half */
  spawnPointsFor(round) {
    const pts = [{ x: 30, y: 26 }, { x: LEVELS.W - 30, y: 26 }];
    for (const p of this.platformsFor(round)) {
      if (p.type === 'ground') continue;
      if (p.y < 380) {
        pts.push({ x: p.x + 14, y: p.y - 4 });
        pts.push({ x: p.x + p.w - 14, y: p.y - 4 });
      }
    }
    return pts;
  },
};

/* Enemy behaviour table. round = first round this type appears. */
const ENEMY_TYPES = {
  chicken: { w: 30, h: 28, speed: 0.95, jump: -6.6, jumpChance: 0.0012, round: 1, flying: false, score: 100 },
  pig:     { w: 30, h: 26, speed: 1.15, jump: -7.2, jumpChance: 0.003,  round: 3, flying: false, score: 150 },
  bee:     { w: 26, h: 24, speed: 1.35, jump: 0,    jumpChance: 0,      round: 5, flying: true,  score: 200 },
  cactus:  { w: 28, h: 30, speed: 1.55, jump: -8.0, jumpChance: 0.005,  round: 7, flying: false, score: 300 },
};

const ENEMY_ORDER = ['chicken', 'pig', 'bee', 'cactus'];

/* Fruit rain rewards (round-clear bonus pickups) */
const FRUITS = {
  strawberry: 100,
  apple: 150,
  banana: 200,
  carrot: 250,
  melon: 300,
  cherry: 400,
};
const FRUIT_NAMES = Object.keys(FRUITS);
