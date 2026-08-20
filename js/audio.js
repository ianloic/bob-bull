/* ============================================================
 * Bob the Bull — audio.js
 * WebAudio synthesized SFX + a cheerful chiptune loop.
 * No external assets: everything is generated.
 * ============================================================ */
'use strict';

const AudioSys = (() => {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let musicGain = null;
  let noiseBuf = null;
  let musicOn = true;
  let musicTimer = null;
  let nextNoteTime = 0;
  let step = 0;
  let started = false;
  let muted = false;

  /* ---------- init (must be called from a user gesture) ---------- */
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;
    sfxGain.connect(master);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.42;
    musicGain.connect(master);
    // white noise buffer for "whoosh/puff" sounds
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    started = true;
  }

  function toggleMusic() {
    musicOn = !musicOn;
    if (musicOn && ctx) startMusic();
    return musicOn;
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.5;
    return muted;
  }

  function isMuted() { return muted; }

  /* ---------- low-level helpers ---------- */
  function tone({ type = 'square', f0, f1 = null, dur = 0.12, vol = 0.2, when = 0, glide = false, dest = null }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (glide || f1 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest || sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ dur = 0.15, vol = 0.2, freq = 1200, q = 1, type = 'bandpass', when = 0 }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  /* ---------- public SFX ---------- */
  const sfx = {
    jump()    { tone({ type: 'square', f0: 300, f1: 620, dur: 0.14, vol: 0.12 }); },
    blow()    { noise({ dur: 0.12, vol: 0.16, freq: 900, q: 0.8 }); tone({ type: 'sine', f0: 500, f1: 240, dur: 0.14, vol: 0.08 }); },
    trap()    { tone({ type: 'sine', f0: 340, f1: 520, dur: 0.22, vol: 0.16 }); tone({ type: 'sine', f0: 520, f1: 780, dur: 0.22, vol: 0.1, when: 0.05 }); },
    pop()     { tone({ type: 'triangle', f0: 700, f1: 180, dur: 0.16, vol: 0.24 }); noise({ dur: 0.1, vol: 0.2, freq: 2200, q: 0.6, type: 'highpass' }); },
    chain(n)  { const base = 440 * Math.pow(1.12, Math.min(n, 10)); tone({ type: 'square', f0: base, dur: 0.09, vol: 0.14 }); tone({ type: 'square', f0: base * 1.5, dur: 0.12, vol: 0.12, when: 0.06 }); },
    fruit(v)  { tone({ type: 'square', f0: 880, f1: 1320, dur: 0.1, vol: 0.12 }); tone({ type: 'square', f0: 1320, dur: 0.14, vol: 0.1, when: 0.07 }); },
    death()   { tone({ type: 'sawtooth', f0: 500, f1: 90, dur: 0.7, vol: 0.2, glide: true }); noise({ dur: 0.5, vol: 0.18, freq: 400, q: 0.6 }); },
    spawn()   { tone({ type: 'triangle', f0: 200, f1: 90, dur: 0.25, vol: 0.12, glide: true }); },
    clear()   { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.16, vol: 0.12, when: i * 0.09 })); },
    select()  { tone({ type: 'square', f0: 660, dur: 0.07, vol: 0.1 }); },
    timeWarn(){ tone({ type: 'square', f0: 880, dur: 0.08, vol: 0.1 }); tone({ type: 'square', f0: 880, dur: 0.08, vol: 0.1, when: 0.14 }); },
  };

  /* ---------- chiptune music loop ---------- */
  // Two-bar cheerful melody in C major, square lead + square bass + hats.
  const NOTE = { C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
                 C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
                 C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880.0, R: null };
  // 32 steps of 16ths @ 132 BPM ≈ 0.1136 s/step → ~3.6 s loop
  const BPM = 132, STEP_DUR = 60 / BPM / 4;
  const LEAD = [
    'E4','E4','R','E4','R','C4','E4','R','G4','R','R','R','R','G3','R','R',
    'C4','R','R','G3','R','E3','R','A3','R','B3','R','A3','G3','E4','G4','A4',
  ];
  const LEAD2 = [
    'R','R','C4','R','G4','E4','R','C4','R','R','G4','R','E4','C4','D4','E4',
    'C4','R','A3','R','F4','R','A4','R','G4','R','E4','R','C4','D4','R','R',
  ];
  const BASS = [
    'C3','R','C3','R','C3','R','C3','R','G3','R','G3','R','G3','R','G3','R',
    'A3','R','A3','R','F3','R','F3','R','G3','R','G3','R','C3','R','G3','R',
  ];
  const BASS2 = [
    'F3','R','F3','R','F3','R','F3','R','G3','R','G3','R','G3','R','G3','R',
    'E3','R','E3','R','A3','R','A3','R','D3','R','G3','R','C3','R','C3','R',
  ];
  const HATS = [1,0,1,0,1,0,1,1, 1,0,1,0,1,0,1,0, 1,0,1,0,1,0,1,1, 1,0,1,0,1,0,1,0];

  function scheduleStep(s, t) {
    const bar = Math.floor(s / 32) % 2;
    const lead = (bar === 0 ? LEAD : LEAD2)[s % 32];
    const bass = (bar === 0 ? BASS : BASS2)[s % 32];
    if (bass) tone({ type: 'square', f0: NOTE[bass], dur: STEP_DUR * 1.8, vol: 0.16, when: t, dest: musicGain });
    if (lead) tone({ type: 'square', f0: NOTE[lead], dur: STEP_DUR * 1.1, vol: 0.085, when: t, dest: musicGain });
    if (HATS[s % 32]) noise({ dur: 0.03, vol: 0.05, freq: 6000, q: 1, type: 'highpass', when: t });
  }

  function startMusic() {
    if (!ctx || musicTimer) return;
    nextNoteTime = ctx.currentTime + 0.1;
    step = 0;
    musicTimer = setInterval(() => {
      if (!ctx || !musicOn) return;
      const ahead = ctx.currentTime + 0.18;
      while (nextNoteTime < ahead) {
        scheduleStep(step, nextNoteTime - ctx.currentTime);
        nextNoteTime += STEP_DUR;
        step = (step + 1) % 64;
      }
    }, 60);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  return {
    init,
    get ready() { return !!ctx; },
    get musicOn() { return musicOn; },
    toggleMusic,
    setMuted,
    isMuted,
    startMusic,
    stopMusic,
    sfx,
  };
})();
