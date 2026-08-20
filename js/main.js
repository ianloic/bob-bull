/* ============================================================
 * Bob the Bull — main.js
 * App shell: screen state machine, input (keyboard + touch),
 * fixed-timestep game loop, DOM overlay wiring.
 * ============================================================ */
'use strict';

(() => {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);

  const $ = id => document.getElementById(id);
  const overlayTitle = $('overlay-title');
  const overlayPause = $('overlay-pause');
  const overlayOver = $('overlay-over');
  const finalScore = $('final-score');
  const finalHi = $('final-hi');
  const newhiBadge = $('newhi-badge');

  let mainState = 'title';   // title | playing | over
  let paused = false;

  const STEP = 1000 / 60;

  /* ---------------- screens ---------------- */
  function show(el, on) { el.classList.toggle('hidden', !on); }

  function startGame() {
    AudioSys.init();
    AudioSys.setMuted(AudioSys.isMuted());
    AudioSys.startMusic();
    game.start();
    mainState = 'playing';
    paused = false;
    show(overlayTitle, false);
    show(overlayPause, false);
    show(overlayOver, false);
    AudioSys.sfx.select();
  }

  function togglePause() {
    if (mainState !== 'playing') return;
    paused = !paused;
    show(overlayPause, paused);
    AudioSys.sfx.select();
  }

  function showGameOver() {
    mainState = 'over';
    paused = false;
    finalScore.textContent = String(game.score).padStart(7, '0');
    finalHi.textContent = String(game.hi).padStart(7, '0');
    show(newhiBadge, game.score > 0 && game.score >= game.hi);
    show(overlayOver, true);
  }

  /* ---------------- keyboard ---------------- */
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    KeyZ: 'blow', KeyX: 'blow', ShiftLeft: 'blow', ShiftRight: 'blow',
  };

  window.addEventListener('keydown', e => {
    AudioSys.init();
    const code = e.code;
    if (code === 'Enter' || code === 'NumpadEnter') {
      if (mainState !== 'playing') { e.preventDefault(); startGame(); }
      return;
    }
    if (code === 'KeyP' || code === 'Escape') { togglePause(); return; }
    if (code === 'KeyM') {
      AudioSys.setMuted(!AudioSys.isMuted());
      AudioSys.sfx.select();
      return;
    }
    const c = keyMap[code];
    if (c) {
      e.preventDefault();
      if (!e.repeat) game.input[c] = true;
    }
  });

  window.addEventListener('keyup', e => {
    const c = keyMap[e.code];
    if (c) game.input[c] = false;
  });

  window.addEventListener('blur', () => {
    for (const k in game.input) game.input[k] = false;
    if (mainState === 'playing' && !paused) togglePause();
  });

  /* ---------------- touch controls ---------------- */
  function bindTouch(id, flag) {
    const el = $(id);
    if (!el) return;
    const on = e => { e.preventDefault(); AudioSys.init(); game.input[flag] = true; };
    const off = e => { e.preventDefault(); game.input[flag] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  }
  bindTouch('t-left', 'left');
  bindTouch('t-right', 'right');
  bindTouch('t-jump', 'jump');
  bindTouch('t-blow', 'blow');

  /* ---------------- buttons ---------------- */
  $('btn-start').addEventListener('click', startGame);
  $('btn-resume').addEventListener('click', togglePause);
  $('btn-again').addEventListener('click', startGame);
  overlayTitle.addEventListener('click', e => { if (e.target === overlayTitle) startGame(); });

  /* ---------------- main loop ---------------- */
  let last = performance.now();
  let acc = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    acc += now - last;
    last = now;
    if (acc > 250) acc = 250;
    while (acc >= STEP) {
      if (mainState === 'playing' && !paused && !window.__dsh_freeze) {
        game.update();
        if (game.state === 'over') showGameOver();
      }
      acc -= STEP;
    }
    game.draw();
  }
  requestAnimationFrame(loop);

  /* Dev/test hook: open the page with #autotest to auto-play the game.
   * Runs deterministic simulation bursts + draws, then reports JS errors
   * in document.title so headless checks can verify the game runs. */
  if (location.hash.indexOf('autotest') >= 0) {
    const errors = [];
    window.addEventListener('error', e => errors.push(String(e.message)));
    window.addEventListener('unhandledrejection', e => errors.push(String(e.reason && e.reason.message || e.reason)));
    startGame();
    let tick = 0;
    const iv = setInterval(() => {
      tick++;
      game.input.left = tick % 240 < 120;
      game.input.right = tick % 240 >= 120;
      game.input.jump = (tick % 90) < 18;
      game.input.blow = (tick % 40) < 8;
      for (let i = 0; i < 120; i++) {
        game.update();
        if (i % 60 === 0) game.draw();
      }
      if (tick >= 400) {
        clearInterval(iv);
        for (const k in game.input) game.input[k] = false;
        document.title = 'AUTOTEST' + (errors.length ? '|ERRORS:' + errors.join(' || ') : '|CLEAN') +
          '|state:' + game.state + '|round:' + game.round + '|score:' + game.score +
          '|lives:' + game.lives + '|hi:' + game.hi;
      }
    }, 20);
  }

  /* Dev/test hook: #shot — auto-plays until a photogenic mid-game frame,
   * then freezes the simulation so a headless screenshot can be taken. */
  if (location.hash.indexOf('shot') >= 0) {
    const errors = [];
    window.addEventListener('error', e => errors.push(String(e.message)));
    startGame();
    let t = 0;
    const iv = setInterval(() => {
      t++;
      game.input.right = true;
      game.input.left = false;
      game.input.jump = (t % 70) < 10;
      game.input.blow = (t % 36) < 8;
      for (let i = 0; i < 60; i++) game.update();
      const nice = game.state === 'play' && game.enemies.length >= 2 && game.bubbles.length >= 1;
      if (t >= 300 || nice) {
        clearInterval(iv);
        for (const k in game.input) game.input[k] = false;
        window.__dsh_freeze = true;
        game.draw();
        document.title = 'SHOT' + (errors.length ? '|ERRORS:' + errors.join('||') : '|CLEAN') +
          '|state:' + game.state + '|round:' + game.round + '|score:' + game.score +
          '|enemies:' + game.enemies.length + '|bubbles:' + game.bubbles.length;
      }
    }, 20);
  }

  /* Dev/test hook: #pixelcheck — freezes a mid-game frame and reports
   * canvas pixel statistics in document.title (verifies rendering). */
  if (location.hash.indexOf('pixelcheck') >= 0) {
    const errors = [];
    window.addEventListener('error', e => errors.push(String(e.message)));
    startGame();
    let t = 0;
    const iv = setInterval(() => {
      t++;
      game.input.right = t % 240 < 120;
      game.input.left = t % 240 >= 120;
      game.input.jump = (t % 70) < 12;
      game.input.blow = (t % 32) < 6;
      for (let i = 0; i < 60; i++) game.update();
      if (t >= 200) {
        clearInterval(iv);
        for (const k in game.input) game.input[k] = false;
        window.__dsh_freeze = true;
        game.draw();
        try {
          const c = document.getElementById('game');
          const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let sky = 0, green = 0, dirt = 0, cream = 0, bubble = 0;
          const colors = new Set();
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            if (b > 150 && r < 160 && g > 140) sky++;
            if (g > 120 && g > r + 15 && g > b + 15) green++;
            if (r > 100 && r > g + 25 && g > b && b < 120) dirt++;
            if (r > 200 && g > 175 && b > 140 && r >= g && g >= b) cream++;
            if (r > 140 && g > 190 && b > 220) bubble++;
            colors.add((r >> 4) + ',' + (g >> 4) + ',' + (b >> 4));
          }
          document.title = 'PIXELCHECK' + (errors.length ? '|ERRORS:' + errors.join('||') : '|CLEAN') +
            '|sky:' + sky + '|green:' + green + '|dirt:' + dirt + '|cream:' + cream + '|bubble:' + bubble +
            '|colors:' + colors.size + '|enemies:' + game.enemies.length + '|bubbles:' + game.bubbles.length +
            '|state:' + game.state + '|score:' + game.score;
        } catch (err) {
          document.title = 'PIXELCHECK|ERRORS:' + errors.join('||') + '||' + err;
        }
      }
    }, 20);
  }
})();
