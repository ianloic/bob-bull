/* ============================================================
 * Bob the Bull — logic test (Node, no browser needed)
 * Loads the game scripts into a VM with a stubbed canvas/audio
 * environment and verifies core mechanics deterministically.
 * Run: node tests/logic.test.js
 * ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

/* ---- universal no-op canvas 2D context ---- */
function makeCtx() {
  const store = { canvas: { width: 800, height: 600 } };
  const mk = () => new Proxy(function () {}, {
    get(t, p) {
      if (p in store) return store[p];
      if (p === Symbol.toPrimitive) return () => 0;
      if (typeof p === 'string' && ['call', 'apply', 'bind', 'prototype', 'length', 'name', 'arguments'].includes(p)) return undefined;
      return mk();
    },
    set(t, p, v) { store[p] = v; return true; },
    apply() { return mk(); },
    construct() { return mk(); },
  });
  return mk();
}

/* ---- build shared script context ---- */
const files = ['audio.js', 'sprites.js', 'levels.js', 'game.js'];
const src = files.map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n;\n')
  + '\n;this.Game = Game; this.AudioSys = AudioSys; this.Sprite = Sprite;'
  + ' this.LEVELS = LEVELS; this.ENEMY_TYPES = ENEMY_TYPES; this.BUBBLE_CFG = BUBBLE_CFG;';

const sandbox = {
  window: {},
  console,
  Math, Date, JSON,
  localStorage: undefined,
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'game-bundle.js' });

const { Game, BUBBLE_CFG, ENEMY_TYPES } = sandbox;
const $ = sandbox;

let failures = 0;
function assert(cond, msg) {
  if (cond) { console.log('  ✓', msg); }
  else { failures++; console.error('  ✗ FAIL:', msg); }
}

const newGame = () => new Game({ getContext: () => makeCtx() });

function wanderEnemy(x, y, type) {
  const T = ENEMY_TYPES[type || 'chicken'];
  return {
    type: type || 'chicken', x, y, w: T.w, h: T.h, vx: 0, vy: 0, dir: 1,
    speed: T.speed, onGround: false, walkT: 0, t: 0, phase: 0,
    state: 'wander', enterT: 0, stunT: 0, baseY: y,
  };
}

console.log('== start / intro / play ==');
{
  const g = newGame();
  g.start();
  assert(g.state === 'intro', 'starts in intro');
  assert(g.round === 1 && g.lives === 3, 'round 1, 3 lives');
  for (let i = 0; i < 120; i++) g.update();
  assert(g.state === 'play', 'reaches play after intro');
  assert(g.player.onGround, 'player lands on ground');
  assert(g.enemies.length > 0, 'enemies spawned (' + g.enemies.length + ')');
}

console.log('== bubble trap + pop scoring ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 120; i++) g.update();
  g.enemies = [wanderEnemy(400, 300)];
  g.bubbles = [{ x: 410, y: 310, vx: 0, vy: 0, r: BUBBLE_CFG.R, phase: 0, t: 0, state: 'rise', life: 0, trapped: null }];
  g.checkCollisions();
  assert(g.enemies[0].state === 'trapped', 'enemy trapped in bubble');
  assert(g.bubbles[0].trapped !== null, 'bubble carries enemy');
  // player pops it
  g.player.x = 388; g.player.y = 288;
  g.checkCollisions();
  assert(g.enemies.length === 0, 'popped enemy removed');
  assert(g.score === 100, 'pop scores 100 (got ' + g.score + ')');
  assert(g.bubbles.length === 0, 'bubble removed');
}

console.log('== chain bonus ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 120; i++) g.update();
  g.enemies = [wanderEnemy(200, 300), wanderEnemy(240, 300)];
  g.bubbles = [
    { x: 210, y: 310, vx: 0, vy: 0, r: BUBBLE_CFG.R, phase: 0, t: 0, state: 'rise', life: 0, trapped: null },
    { x: 250, y: 310, vx: 0, vy: 0, r: BUBBLE_CFG.R, phase: 0, t: 0, state: 'rise', life: 0, trapped: null },
  ];
  g.checkCollisions(); // trap both
  assert(g.enemies.every(e => e.state === 'trapped'), 'both enemies trapped');
  g.player.x = 190; g.player.y = 288;
  g.checkCollisions(); // pop first
  assert(g.score === 100, 'first pop 100');
  g.player.x = 230; g.player.y = 288;
  g.checkCollisions(); // pop second quickly → chain
  assert(g.score === 300, 'chain pop scores 200 more (total ' + g.score + ')');
  assert(g.chain === 2, 'chain counter = 2');
}

console.log('== trapped bubble reaches top → enemy escapes ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 120; i++) g.update();
  g.enemies = [wanderEnemy(400, 300)];
  g.bubbles = [{ x: 410, y: 310, vx: 0, vy: 0, r: BUBBLE_CFG.R, phase: 0, t: 0, state: 'rise', life: 0, trapped: null }];
  g.checkCollisions(); // trap
  g.bubbles[0].y = 10; // near top
  g.updateBubbles();   // should pop → enemy stunned
  assert(g.enemies.length === 1, 'enemy still in play');
  assert(g.enemies[0].state === 'stunned', 'enemy is stunned after escape');
  assert(g.bubbles.length === 0, 'bubble popped');
}

console.log('== round clear → bonus rain → next round ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 120; i++) g.update();
  g.enemies = [];
  g.update();
  assert(g.state === 'clear', 'clear state after last enemy gone');
  for (let i = 0; i < 140; i++) g.update();
  assert(g.state === 'rain', 'rain state after clear banner');
  let sawFruit = false;
  for (let i = 0; i < 300; i++) { g.update(); if (g.fruits.length > 0) sawFruit = true; }
  assert(sawFruit, 'fruits spawned during rain');
  // collect a fruit by standing on it
  if (g.fruits.length) {
    const before = g.score;
    const f = g.fruits[0];
    g.player.x = f.x - g.player.w / 2;
    g.player.y = f.y - g.player.h / 2;
    g.updateFruits();
    assert(g.score > before, 'fruit collected adds score');
  }
  let guard = 0;
  while (g.state !== 'intro' && guard++ < 2000) g.update();
  assert(g.round === 2, 'advanced to round 2 (got ' + g.round + ')');
}

console.log('== timer timeout kills player ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 120; i++) g.update();
  g.timer = 1; g.timerF = 59;
  g.update();
  assert(g.player.dead, 'player dies on timeout');
}

console.log('== deaths → game over ==');
{
  const g = newGame();
  g.start();
  let deaths = 0, guard = 0;
  while (g.state !== 'over' && guard++ < 20000) {
    g.update();
    if (g.state === 'play' && !g.player.dead) { g.playerDie(); deaths++; }
  }
  assert(g.state === 'over', 'reaches game over');
  assert(deaths === 3, 'exactly 3 deaths before game over (got ' + deaths + ')');
  assert(g.lives === 0, 'lives at 0');
}

console.log('== draw smoke test (every path) ==');
{
  const g = newGame();
  g.start();
  for (let i = 0; i < 900; i++) {
    g.input.right = i % 240 < 120;
    g.input.jump = (i % 90) < 15;
    g.input.blow = (i % 40) < 6;
    g.update();
    if (i % 90 === 0) g.draw();
  }
  assert(true, 'draw() ran across states without throwing');
}

console.log(failures === 0 ? '\nALL LOGIC TESTS PASSED' : '\n' + failures + ' FAILURES');
process.exit(failures === 0 ? 0 : 1);
