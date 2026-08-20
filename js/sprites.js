/* ============================================================
 * Bob the Bull — sprites.js
 * All artwork is procedurally drawn with Canvas 2D primitives.
 * Entity convention: e.x/e.y = top-left of bbox, e.w/e.h size.
 * Draw functions centre art on the bbox and use ctx.scale for
 * facing direction (+x is "forward").
 * ============================================================ */
'use strict';

const Sprite = (() => {
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  /* ================= BACKGROUND ================= */
  function drawBackground(ctx, t) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, H - 48);
    sky.addColorStop(0, '#6fc3ff');
    sky.addColorStop(0.75, '#bfe8ff');
    sky.addColorStop(1, '#e8f8ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H - 48);
    // sun
    const sx = 110, sy = 82, sr = 34;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 0.004);
    ctx.strokeStyle = 'rgba(255,220,90,0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath(); ctx.moveTo(sr + 10, 0); ctx.lineTo(sr + 26, 0); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(sx - 10, sy - 8, 8, 0, TAU); ctx.fill();
    // drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < 4; i++) {
      const cw = 90 + (i * 37) % 60;
      const cx = ((t * (0.12 + i * 0.05)) % (W + 260)) - 130 + i * 180;
      const cy = 50 + (i * 53) % 90;
      ellipse(ctx, cx, cy, cw * 0.5, 15, 'rgba(255,255,255,0.9)');
      ellipse(ctx, cx - cw * 0.28, cy + 4, cw * 0.28, 12, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx + cw * 0.3, cy + 5, cw * 0.3, 13, 'rgba(255,255,255,0.85)');
    }
    // rolling hills
    ctx.fillStyle = '#8fd46a';
    ctx.beginPath(); ctx.ellipse(W * 0.22, H - 46, 340, 130, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7cc25c';
    ctx.beginPath(); ctx.ellipse(W * 0.75, H - 44, 400, 150, 0, Math.PI, 0); ctx.fill();
    // barn silhouette (right)
    const bx = W - 150;
    ctx.fillStyle = '#b8432f';
    ctx.fillRect(bx, H - 168, 120, 120);
    ctx.fillStyle = '#f5f0e6';
    ctx.beginPath();
    ctx.moveTo(bx - 14, H - 168);
    ctx.lineTo(bx + 60, H - 216);
    ctx.lineTo(bx + 134, H - 168);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a3324';
    ctx.fillRect(bx + 44, H - 100, 32, 52);
    ctx.fillStyle = '#f0e2c8';
    ctx.fillRect(bx + 12, H - 140, 22, 22);
    ctx.fillRect(bx + 86, H - 140, 22, 22);
    // fence (left)
    ctx.strokeStyle = '#8a6642';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const fx = 40 + i * 46;
      ctx.beginPath(); ctx.moveTo(fx, H - 140); ctx.lineTo(fx, H - 104); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(28, H - 130); ctx.lineTo(210, H - 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, H - 114); ctx.lineTo(210, H - 114); ctx.stroke();
    // ground: grass top + dirt
    ctx.fillStyle = '#5da83f';
    ctx.fillRect(0, H - 48, W, 48);
    ctx.fillStyle = '#7ec454';
    ctx.fillRect(0, H - 48, W, 8);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, H - 40, W, 40);
    ctx.strokeStyle = '#6f4520';
    ctx.lineWidth = 1;
    for (let i = 0; i < W; i += 26) {
      ctx.beginPath(); ctx.moveTo(i, H - 40); ctx.lineTo(i + 8, H - 20); ctx.stroke();
    }
    // grass blades
    ctx.strokeStyle = '#3f8a2c';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < W; i += 14) {
      const gx = i + ((i * 7) % 5);
      ctx.beginPath(); ctx.moveTo(gx, H - 48); ctx.quadraticCurveTo(gx + 2, H - 58, gx + 1, H - 62); ctx.stroke();
    }
  }

  /* ================= PLATFORMS ================= */
  function drawPlatform(ctx, r) {
    if (r.type === 'ground') return; // drawn with background
    if (r.type === 'hay') {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#e8c879');
      g.addColorStop(1, '#c99a45');
      ctx.fillStyle = g;
      rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,20,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(140,100,30,0.5)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < r.w; i += 16) {
        ctx.beginPath(); ctx.moveTo(r.x + i, r.y + 6); ctx.lineTo(r.x + i + 8, r.y + r.h - 6); ctx.stroke();
      }
    } else if (r.type === 'wood') {
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#b07a3e');
      g.addColorStop(1, '#8a5a28');
      ctx.fillStyle = g;
      rr(ctx, r.x, r.y, r.w, r.h, 5); ctx.fill();
      ctx.strokeStyle = '#5f3d18';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(70,45,20,0.6)';
      ctx.lineWidth = 1.2;
      const seg = r.w / Math.max(2, Math.round(r.w / 60));
      for (let i = 1; i < seg; i++) {
        ctx.beginPath(); ctx.moveTo(r.x + r.w * i / seg, r.y + 2); ctx.lineTo(r.x + r.w * i / seg, r.y + r.h - 2); ctx.stroke();
      }
    } else { // stone
      ctx.fillStyle = '#9aa0a8';
      rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
      ctx.strokeStyle = '#5d646c';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(70,75,85,0.6)';
      for (let i = 10; i < r.w; i += 26) {
        ctx.beginPath(); ctx.moveTo(r.x + i, r.y + 3); ctx.lineTo(r.x + i + 9, r.y + r.h - 3); ctx.stroke();
      }
    }
  }

  /* ================= BOB THE BULL ================= */
  // b: {x,y,w,h,facing,walkT,onGround,blowing,invuln,t,dead}
  function drawBob(ctx, b) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const alpha = b.invuln ? (Math.floor(b.t / 4) % 2 === 0 ? 0.45 : 0.95) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (b.dead) ctx.rotate(Math.PI / 2); // lying down
    ctx.scale(b.facing, 1);
    const t = b.t;
    const walk = b.onGround && Math.abs(b.vx || 0) > 0.1 ? 1 : 0;
    const legSwing = Math.sin(b.walkT) * 3.5 * walk;
    // ---- tail
    ctx.strokeStyle = '#7a4a22';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.quadraticCurveTo(-16, -2 + Math.sin(t * 0.1) * 1.5, -18, -6 + Math.sin(t * 0.1) * 2);
    ctx.stroke();
    ctx.fillStyle = '#3f2410';
    ellipse(ctx, -18, -7 + Math.sin(t * 0.1) * 2, 3.4, 2.6, '#3f2410');
    // ---- back legs
    drawLeg(ctx, -8, legSwing * 0.8, b.onGround);
    drawLeg(ctx, -3, -legSwing * 0.8, b.onGround);
    // ---- body
    ctx.fillStyle = '#8a5328';
    rr(ctx, -12, -8, 21, 19, 8); ctx.fill();
    ctx.strokeStyle = '#5f3518'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#e8c9a0';
    ellipse(ctx, -4, 6, 7, 4, '#e8c9a0'); // belly
    // ---- front legs
    drawLeg(ctx, 4, legSwing, b.onGround);
    drawLeg(ctx, 8, -legSwing, b.onGround);
    // ---- head
    ctx.fillStyle = '#8a5328';
    ctx.beginPath(); ctx.arc(9, -6, 9.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5f3518'; ctx.lineWidth = 1.4; ctx.stroke();
    // ears
    ctx.fillStyle = '#6f421f';
    ellipse(ctx, 3.5, -13.5, 3, 2.2, '#6f421f');
    ellipse(ctx, 13, -14, 3, 2.2, '#6f421f');
    // horns (curved, cream)
    ctx.strokeStyle = '#f2ead2';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5.5, -13); ctx.quadraticCurveTo(2, -20, -3, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12.5, -13); ctx.quadraticCurveTo(15, -21, 21, -20.5); ctx.stroke();
    ctx.lineCap = 'butt';
    // muzzle patch
    ctx.fillStyle = '#f6e3c4';
    ctx.beginPath(); ctx.ellipse(13.5, -0.5, 6, 5.5, 0.15, 0, TAU); ctx.fill();
    // nostrils
    ctx.fillStyle = '#5f3518';
    ellipse(ctx, 15.5, 0.5, 1.1, 1.4, '#5f3518');
    ellipse(ctx, 18.6, -0.4, 1.1, 1.4, '#5f3518');
    // mouth
    ctx.strokeStyle = '#5f3518'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(15, 3.2, 3, 0.2, Math.PI - 0.4); ctx.stroke();
    // eye
    ellipse(ctx, 9.6, -7.5, 3.4, 3.6, '#fff');
    ctx.fillStyle = '#241505';
    ellipse(ctx, 11, -7.5, 1.7, 1.8, '#241505');
    ctx.fillStyle = '#fff';
    ellipse(ctx, 11.5, -8.1, 0.7, 0.7, '#fff');
    // blowing puffed cheeks + open mouth
    if (b.blowing) {
      ctx.fillStyle = '#c96f3a';
      ellipse(ctx, 8.5, 1.5, 4, 3.4, '#c96f3a');
      ctx.fillStyle = '#7a2d12';
      ctx.beginPath(); ctx.arc(19.5, 2.4, 1.9, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawLeg(ctx, x, swing, onGround) {
    ctx.save();
    ctx.translate(x, 8);
    ctx.rotate(swing * 0.12);
    ctx.fillStyle = '#6f421f';
    if (onGround) {
      rr(ctx, -2.2, -2, 4.4, 8, 2); ctx.fill();
      ctx.fillStyle = '#4a2a12';
      rr(ctx, -2.6, 5, 5.2, 2.6, 1.2); ctx.fill();
    } else {
      // tucked leg
      rr(ctx, -2.2, -1, 4.4, 5, 2); ctx.fill();
    }
    ctx.restore();
  }

  /* ================= ENEMIES ================= */
  // Generic wrapper: translate to centre, flip by dir, pass c (ctx)
  function enemyPose(c, e, fn) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    c.save();
    c.translate(cx, cy);
    c.scale(e.dir, 1);
    fn(c, e);
    c.restore();
  }

  function drawChicken(ctx, e) {
    enemyPose(ctx, e, (c, en) => {
      const t = en.t;
      const walk = en.state === 'wander' ? Math.sin(en.walkT) * 2 : 0;
      const stunned = en.state === 'stunned';
      // tail
      c.fillStyle = '#e8e2d8';
      for (let i = 0; i < 3; i++) c.beginPath(), c.arc(-11, -2 + i * 4, 3.4, 0, TAU), c.fill();
      // body
      ellipse(c, -1, 3, 9.5, 8.5, '#f4efe6', '#b8b0a0', 1.2);
      // wing
      ellipse(c, -3, 4, 5.5, 4, '#e0d8c8');
      // legs
      c.strokeStyle = '#e8923c'; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-5, 10); c.lineTo(-5 + walk, 15); c.stroke();
      c.beginPath(); c.moveTo(3, 10); c.lineTo(3 - walk, 15); c.stroke();
      // head
      ellipse(c, 8, -5, 6.2, 5.6, '#f4efe6', '#b8b0a0', 1.2);
      // comb
      c.fillStyle = '#e23d28';
      c.beginPath(); c.arc(5.5, -10.5, 2.2, 0, TAU); c.fill();
      c.beginPath(); c.arc(8.2, -11.4, 2.6, 0, TAU); c.fill();
      c.beginPath(); c.arc(10.8, -10.2, 2.2, 0, TAU); c.fill();
      // beak
      c.fillStyle = '#f5a623';
      c.beginPath(); c.moveTo(13.5, -5.5); c.lineTo(18, -3.8); c.lineTo(13.5, -2); c.closePath(); c.fill();
      // eye
      if (stunned) {
        c.strokeStyle = '#333'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(7.6, -7.4); c.lineTo(10.6, -4.4); c.stroke();
        c.beginPath(); c.moveTo(10.6, -7.4); c.lineTo(7.6, -4.4); c.stroke();
        // stars
        c.fillStyle = '#ffd23f';
        for (let i = 0; i < 3; i++) {
          const a = t * 0.15 + i * 2.1;
          c.save(); c.translate(-6 - i * 2, -14 + Math.sin(t * 0.3 + i) * 2);
          c.rotate(t * 0.2); star(c, 2.2); c.restore();
        }
      } else {
        ellipse(c, 9.6, -6.6, 2.2, 2.6, '#fff');
        c.fillStyle = '#222'; ellipse(c, 10.6, -6.6, 1.1, 1.2, '#222');
      }
    });
  }

  function drawPig(ctx, e) {
    enemyPose(ctx, e, (c, en) => {
      const t = en.t;
      const walk = en.state === 'wander' ? Math.sin(en.walkT) * 2 : 0;
      const stunned = en.state === 'stunned';
      // curly tail
      c.strokeStyle = '#d88aa0'; c.lineWidth = 2.6;
      c.beginPath(); c.arc(-12, 2, 3.4, Math.PI * 0.2, Math.PI * 1.6); c.stroke();
      // body
      ellipse(c, -2, 3.5, 9.5, 8, '#f0a8bc', '#c97a92', 1.2);
      // legs
      c.fillStyle = '#d88aa0';
      c.fillRect(-8, 9, 4.2, 5);
      c.fillRect(0, 9, 4.2, 5);
      // head
      ellipse(c, 7.5, -6.5, 7, 6.6, '#f0a8bc', '#c97a92', 1.2);
      // ears
      c.fillStyle = '#d88aa0';
      c.beginPath(); c.moveTo(3, -11); c.lineTo(1.5, -15); c.lineTo(6.5, -12); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(11, -11.5); c.lineTo(13.5, -15); c.lineTo(14.5, -10); c.closePath(); c.fill();
      // snout
      ellipse(c, 12, -3.6, 4.2, 3.4, '#d88aa0', '#b86782', 1);
      c.fillStyle = '#8a4a5e';
      ellipse(c, 11, -3.6, 0.9, 1.1, '#8a4a5e');
      ellipse(c, 13.6, -3.6, 0.9, 1.1, '#8a4a5e');
      // eye
      if (stunned) {
        c.strokeStyle = '#333'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(6.4, -9.4); c.lineTo(9.4, -6.4); c.stroke();
        c.beginPath(); c.moveTo(9.4, -9.4); c.lineTo(6.4, -6.4); c.stroke();
        c.fillStyle = '#ffd23f';
        for (let i = 0; i < 3; i++) {
          c.save(); c.translate(-5 - i * 2.4, -16 + Math.sin(t * 0.25 + i * 1.3) * 2); c.rotate(t * 0.18); star(c, 2.2); c.restore();
        }
      } else {
        ellipse(c, 8, -8.4, 2.3, 2.7, '#fff');
        c.fillStyle = '#222'; ellipse(c, 9, -8.4, 1.1, 1.2, '#222');
      }
      // blush
      c.fillStyle = 'rgba(255,120,150,0.5)';
      ellipse(c, 4.5, -3.4, 1.8, 1.2, 'rgba(255,120,150,0.5)');
      if (walk) { c.fillStyle = '#d88aa0'; c.fillRect(-8 + walk, 9, 4.2, 5); c.fillRect(0 - walk, 9, 4.2, 5); }
    });
  }

  function drawBee(ctx, e) {
    enemyPose(ctx, e, (c, en) => {
      const t = en.t;
      const flap = Math.sin(t * 0.5) * 0.9;
      // wings (behind body)
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.strokeStyle = 'rgba(180,200,220,0.9)'; c.lineWidth = 1;
      c.save(); c.translate(1, -7); c.rotate(-0.5 - flap * 0.6);
      ellipse(c, 0, 0, 5.5, 3, 'rgba(255,255,255,0.85)', 'rgba(180,200,220,0.9)', 1); c.restore();
      c.save(); c.translate(-4, -6); c.rotate(0.4 + flap * 0.6);
      ellipse(c, 0, 0, 5, 2.8, 'rgba(255,255,255,0.85)', 'rgba(180,200,220,0.9)', 1); c.restore();
      // stinger
      c.fillStyle = '#3a3a3a';
      c.beginPath(); c.moveTo(-9.5, 1); c.lineTo(-13.5, 1); c.lineTo(-9.5, 3.4); c.closePath(); c.fill();
      // body
      ellipse(c, -1, 0.5, 8.5, 6.5, '#ffd93b', '#c9a020', 1.2);
      // stripes (clip to body)
      c.save();
      c.beginPath(); c.ellipse(-1, 0.5, 8.5, 6.5, 0, 0, TAU); c.clip();
      c.fillStyle = '#3a3a3a';
      c.fillRect(-5.5, -8, 3.4, 17);
      c.fillRect(1, -8, 3.4, 17);
      c.restore();
      // head
      ellipse(c, 8.5, -3.5, 5, 4.6, '#ffd93b', '#c9a020', 1.2);
      // angry eyes
      ellipse(c, 9.2, -4.6, 2, 2.3, '#fff');
      c.fillStyle = '#222'; ellipse(c, 10.1, -4.4, 1, 1.1, '#222');
      c.strokeStyle = '#222'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(7.8, -7.4); c.lineTo(10.8, -6); c.stroke();
      // antennae
      c.strokeStyle = '#222'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(8, -7.6); c.quadraticCurveTo(8, -11, 6, -11.4); c.stroke();
      c.beginPath(); c.moveTo(11, -7.6); c.quadraticCurveTo(11.4, -11, 13, -11.4); c.stroke();
      c.fillStyle = '#222';
      c.beginPath(); c.arc(6, -11.4, 1.1, 0, TAU); c.fill();
      c.beginPath(); c.arc(13, -11.4, 1.1, 0, TAU); c.fill();
    });
  }

  function drawCactus(ctx, e) {
    enemyPose(ctx, e, (c, en) => {
      const t = en.t;
      const hop = en.state === 'wander' ? Math.abs(Math.sin(en.walkT * 0.9)) * -3 : 0;
      const stunned = en.state === 'stunned';
      c.translate(0, hop);
      // body
      const g = c.createLinearGradient(0, -14, 0, 12);
      g.addColorStop(0, '#58c44a');
      g.addColorStop(1, '#2f8f2a');
      c.fillStyle = g;
      rr(c, -11, -13, 22, 25, 9); c.fill();
      c.strokeStyle = '#1f6a1c'; c.lineWidth = 1.4; c.stroke();
      // spikes
      c.strokeStyle = '#eaf7e4'; c.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + t * 0.001;
        const px = Math.cos(a) * 11, py = Math.sin(a) * 12 - 0.5;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4); c.stroke();
      }
      // flower on top
      c.fillStyle = '#ff6fa5';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        c.beginPath(); c.arc(Math.cos(a) * 2.6, -15 + Math.sin(a) * 2.6, 1.9, 0, TAU); c.fill();
      }
      c.fillStyle = '#ffe27a';
      c.beginPath(); c.arc(0, -15, 1.8, 0, TAU); c.fill();
      // eyes
      if (stunned) {
        c.strokeStyle = '#0e3a0c'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-4.4, -7.4); c.lineTo(-1.4, -4.4); c.stroke();
        c.beginPath(); c.moveTo(-1.4, -7.4); c.lineTo(-4.4, -4.4); c.stroke();
        c.fillStyle = '#ffd23f';
        for (let i = 0; i < 3; i++) {
          c.save(); c.translate(-5 - i * 2.4, -18 + Math.sin(t * 0.3 + i) * 2); c.rotate(t * 0.2); star(c, 2.2); c.restore();
        }
      } else {
        ellipse(c, -2.4, -6.6, 2.6, 3, '#fff');
        ellipse(c, 2.4, -6.6, 2.6, 3, '#fff');
        c.fillStyle = '#143b10';
        ellipse(c, -1.4, -6.4, 1.2, 1.4, '#143b10');
        ellipse(c, 3.4, -6.4, 1.2, 1.4, '#143b10');
        // angry brows
        c.strokeStyle = '#143b10'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-5.6, -10.4); c.lineTo(0.2, -8.6); c.stroke();
        c.beginPath(); c.moveTo(5.6, -10.4); c.lineTo(-0.2, -8.6); c.stroke();
      }
      // mouth
      c.strokeStyle = '#143b10'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(0, 0.5, 2.4, 0.4, Math.PI - 0.4); c.stroke();
    });
  }

  function drawEnemy(ctx, e) {
    switch (e.type) {
      case 'chicken': drawChicken(ctx, e); break;
      case 'pig': drawPig(ctx, e); break;
      case 'bee': drawBee(ctx, e); break;
      case 'cactus': drawCactus(ctx, e); break;
    }
  }

  /* ================= BUBBLES ================= */
  function drawBubble(ctx, b) {
    const wob = Math.sin(b.t * 0.2 + b.phase) * 0.07;
    const rx = b.r * (1 + wob), ry = b.r * (1 - wob);
    ctx.save();
    ctx.globalAlpha = 0.95;
    // inner glow
    const g = ctx.createRadialGradient(b.x - rx * 0.3, b.y - ry * 0.3, rx * 0.1, b.x, b.y, rx);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.5, 'rgba(170,225,255,0.28)');
    g.addColorStop(1, 'rgba(120,200,255,0.12)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(b.x, b.y, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(b.x, b.y, rx, ry, 0, 0, TAU); ctx.stroke();
    // highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x - rx * 0.35, b.y - ry * 0.4, rx * 0.28, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    // trapped enemy inside
    if (b.trapped) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(0.6, 0.6);
      // draw the enemy centred at the bubble centre
      const saved = { x: b.trapped.x, y: b.trapped.y };
      b.trapped.x = -b.trapped.w / 2;
      b.trapped.y = -b.trapped.h / 2;
      b.trapped.t = b.t;
      drawEnemy(ctx, b.trapped);
      b.trapped.x = saved.x; b.trapped.y = saved.y;
      ctx.restore();
    }
    ctx.restore();
  }

  /* ================= FRUITS ================= */
  function drawFruit(ctx, f) {
    const s = (f.r || 8) / 8;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(f.t * 0.12 + f.x) * 0.08);
    switch (f.type) {
      case 'strawberry': {
        ctx.fillStyle = '#e23d4e';
        ctx.beginPath(); ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(-7, 2, -6, -3);
        ctx.quadraticCurveTo(-5, -7, 0, -5);
        ctx.quadraticCurveTo(5, -7, 6, -3);
        ctx.quadraticCurveTo(7, 2, 0, 6);
        ctx.fill();
        ctx.fillStyle = '#ff8a5c';
        for (const [sx, sy] of [[-3, -1], [3, -1], [0, 2], [-2, 2.6], [2, 2.6], [-4, 1.4], [4, 1.4]]) {
          ctx.beginPath(); ctx.arc(sx, sy, 0.55, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#3f8f2f';
        ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(-4.5, -9); ctx.lineTo(4.5, -9); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2c6a20'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -11); ctx.stroke();
        break;
      }
      case 'apple': {
        ctx.fillStyle = '#d93b2e';
        ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(-2, -2.4, 2.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(1, -10, -1, -12); ctx.stroke();
        ctx.fillStyle = '#3f8f2f';
        ctx.beginPath(); ctx.ellipse(-1, -11.5, 3.6, 1.8, -0.5, 0, TAU); ctx.fill();
        break;
      }
      case 'banana': {
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.moveTo(-7, 4);
        ctx.quadraticCurveTo(-2, 9, 5, 6);
        ctx.quadraticCurveTo(8, 5, 7, 1);
        ctx.quadraticCurveTo(3, 4, -3, 2);
        ctx.quadraticCurveTo(-6, 1, -7, 4);
        ctx.fill();
        ctx.strokeStyle = '#c9a020'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-2, 8, 5, 6); ctx.stroke();
        ctx.fillStyle = '#7a5a20';
        ctx.beginPath(); ctx.arc(-7, 4, 1.2, 0, TAU); ctx.fill();
        break;
      }
      case 'melon': {
        ctx.fillStyle = '#4caf3f';
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2f8f2a';
        ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI * 0.25, Math.PI * 0.75); ctx.fill();
        ctx.strokeStyle = 'rgba(20,70,18,0.6)'; ctx.lineWidth = 1;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.ellipse(i * 2, 0, 1.6, 6.4, 0, 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = '#7a4a22';
        ctx.beginPath(); ctx.moveTo(-1.6, -6.4); ctx.quadraticCurveTo(0, -9.4, 1.6, -6.4); ctx.fill();
        ctx.strokeStyle = '#2c6a20'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -7.6); ctx.lineTo(-2, -9.6); ctx.stroke();
        break;
      }
      case 'carrot': {
        ctx.fillStyle = '#ff8a3c';
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-4.6, -2); ctx.lineTo(4.6, -2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(180,80,20,0.5)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-1.6, 4); ctx.lineTo(1.4, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1.6, 3); ctx.lineTo(-1.4, -0.6); ctx.stroke();
        ctx.fillStyle = '#3f8f2f';
        ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(-4.6, -6.4); ctx.lineTo(4.6, -6.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2c6a20'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -8.4); ctx.stroke();
        break;
      }
      case 'cherry': {
        for (const [cx, cy] of [[-3, 2.4], [3.4, 2.8]]) {
          ctx.fillStyle = '#d9263a';
          ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(cx - 1, cy - 1.2, 1.1, 0, TAU); ctx.fill();
        }
        ctx.strokeStyle = '#3f8f2f'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-3, -1.2); ctx.quadraticCurveTo(-1, -7, 1.4, -8.4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3.4, -0.8); ctx.quadraticCurveTo(2.6, -5.6, 1.4, -8.4); ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  /* ================= MISC HELPERS ================= */
  function star(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i / 10) * TAU - Math.PI / 2;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // mini bull head for the lives display
  function drawBullHead(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#8a5328';
    ctx.beginPath(); ctx.arc(0, 2, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5f3518'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f6e3c4';
    ctx.beginPath(); ctx.ellipse(3.5, 4.5, 4.4, 3.6, 0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5f3518';
    ellipse(ctx, 5, 5.4, 0.8, 1, '#5f3518');
    ellipse(ctx, 7.6, 4.8, 0.8, 1, '#5f3518');
    ctx.strokeStyle = '#f2ead2';
    ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, -5); ctx.quadraticCurveTo(-7, -11, -12, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -5); ctx.quadraticCurveTo(7, -12, 12, -11); ctx.stroke();
    ctx.lineCap = 'butt';
    ellipse(ctx, 0.5, -1.4, 2.2, 2.5, '#fff');
    ctx.fillStyle = '#241505';
    ellipse(ctx, 1.6, -1.4, 1.1, 1.2, '#241505');
    ctx.restore();
  }

  return {
    drawBackground, drawPlatform, drawBob, drawEnemy, drawBubble, drawFruit, drawBullHead, star,
  };
})();
