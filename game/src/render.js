// MOTHERLODE — the painter.
//
// Warm amber/gold on dark brown earth. No grey moons, no flat vector:
// strata bands with wavy edges, seeded speckles, lantern glows, wooden
// beams, bright-rimmed rocks, and a menacing Mole King. The cover HUD is
// cut to the essentials — score, shaft, depth, lives, one verb counter —
// and the full ledger lives on the game-over screen only.

import { TUNING, SAVE, LEDGER, LEDGER_TOTAL, WITHOUT_PERFECT, PICKS, ORES, fmt } from './config.js';
import { mulberry32, range } from './random.js';

const W = 1280;
const H = 800;

// Seeded speckle field, cached per seed so every frame paints identically.
const speckleCache = new Map();
function speckles(seed) {
  if (!speckleCache.has(seed)) {
    const rng = mulberry32(seed * 7919 + 13);
    const dots = [];
    for (let i = 0; i < 900; i++) {
      dots.push({ x: rng() * W, y: rng() * H, r: 0.6 + rng() * 2.2, a: 0.05 + rng() * 0.22, warm: rng() < 0.6 });
    }
    speckleCache.set(seed, dots);
  }
  return speckleCache.get(seed);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 800, font = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function outlined(ctx, s, x, y, size, fill, stroke = '#1a0d04', lw = 5, align = 'left') {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

export function paint(ctx, state, opts) {
  const shot = (opts && opts.shot) || 'live';
  const time = (opts && opts.time) || 0;
  ctx.save();
  if (state.shakeMs > 0) {
    const s = state.shakeMs / 300;
    ctx.translate((Math.random() - 0.5) * 10 * s, (Math.random() - 0.5) * 8 * s);
  }
  paintBackground(ctx, state, time);
  paintVeins(ctx, state, time);
  paintChunks(ctx, state);
  paintDust(ctx, state);
  paintRocks(ctx, state);
  paintMole(ctx, state, time);
  paintMiner(ctx, state, time);
  // Popups belong to live play only — on the decision / game-over screens
  // they ghost through the overlay and fight the cards and ledger.
  if (shot !== 'decision' && shot !== 'gameover' && state.screen !== 'decision' && state.screen !== 'gameover') {
    paintPopups(ctx, state);
  }
  if (state.goldRush) paintGoldRush(ctx, time);
  paintHud(ctx, state, shot);
  if (state.lamp < 100) paintLampDark(ctx, state);
  if (shot === 'decision' || state.screen === 'decision') paintDecision(ctx, state);
  if (shot === 'gameover' || state.screen === 'gameover') paintGameOver(ctx, state);
  ctx.restore();
}

function paintBackground(ctx, state, time) {
  // Deep earth gradient.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241608');
  g.addColorStop(0.45, '#2e1d0c');
  g.addColorStop(0.8, '#3a2410');
  g.addColorStop(1, '#1c1006');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Strata bands: wavy horizontal layers in browns and ochres.
  const rng = mulberry32(state.seed * 31 + 5);
  const bands = [
    { y: 150, h: 90, c: '#33200f', top: '#4a2e15' },
    { y: 300, h: 110, c: '#2a1a0b', top: '#54371a' },
    { y: 470, h: 120, c: '#38220f', top: '#5d3d1e' },
    { y: 620, h: 180, c: '#241608', top: '#4a2c12' },
  ];
  for (const b of bands) {
    ctx.beginPath();
    ctx.moveTo(0, b.y);
    for (let x = 0; x <= W; x += 64) ctx.lineTo(x, b.y + Math.sin(x / 170 + b.y) * 9 + (rng() - 0.5) * 4);
    ctx.lineTo(W, b.y + b.h);
    ctx.lineTo(0, b.y + b.h);
    ctx.closePath();
    ctx.fillStyle = b.c;
    ctx.fill();
    ctx.strokeStyle = b.top;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, b.y);
    for (let x = 0; x <= W; x += 64) ctx.lineTo(x, b.y + Math.sin(x / 170 + b.y) * 9);
    ctx.stroke();
  }
  // Seeded speckles — the rock is never a flat fill.
  for (const d of speckles(state.seed)) {
    ctx.fillStyle = d.warm ? `rgba(214,164,90,${d.a})` : `rgba(120,84,44,${d.a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, 6.29);
    ctx.fill();
  }
  // Stalactites along the ceiling.
  ctx.fillStyle = '#1c1106';
  const rng2 = mulberry32(state.seed * 17 + 3);
  for (let x = 40; x < W; x += 90 + rng2() * 60) {
    const len = 26 + rng2() * 42;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 14 + rng2() * 10, 0);
    ctx.lineTo(x + 7, len);
    ctx.closePath();
    ctx.fill();
  }
  // Wooden support beams.
  ctx.fillStyle = '#4a2c12';
  for (const bx of [180, 640, 1100]) {
    ctx.fillRect(bx - 14, 0, 28, TUNING.floorY);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(bx - 14, 0, 8, TUNING.floorY);
    ctx.fillStyle = '#4a2c12';
  }
  ctx.fillRect(0, TUNING.floorY - 14, W, 22);
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(0, TUNING.floorY - 14, W, 7);
  // Decorative background mini-veins: small rock lumps with gold flecks
  // set into the wall, so the mid-field never reads empty. Pure decoration.
  const bgR = mulberry32(4242);
  for (let i = 0; i < 7; i++) {
    const bx = 90 + bgR() * 1100;
    const by = 330 + bgR() * 300;
    const br = 12 + bgR() * 16;
    ctx.fillStyle = '#3a2410';
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 1.4, br, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,138,63,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = 'rgba(255,217,77,0.75)';
      ctx.beginPath();
      ctx.arc(bx + (bgR() - 0.5) * br * 1.6, by + (bgR() - 0.5) * br, 2.5 + bgR() * 2, 0, 6.29);
      ctx.fill();
    }
  }
  // Lantern glows (flicker in live mode).
  const flick = 0.85 + 0.15 * Math.sin(time * 6 + state.flicker);
  for (const lx of [180, 640, 1100]) {
    const lg = ctx.createRadialGradient(lx, 120, 8, lx, 120, 260 * flick);
    lg.addColorStop(0, 'rgba(255,196,90,0.34)');
    lg.addColorStop(0.5, 'rgba(255,170,60,0.10)');
    lg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 260, -40, 520, 420);
    // The lantern itself: warm brass cage + bright core.
    ctx.fillStyle = '#2a1a0a';
    rr(ctx, lx - 16, 96, 32, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    rr(ctx, lx - 10, 102, 20, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(lx, 116, 6, 0, 6.29);
    ctx.fill();
  }
  // Floor: packed dirt with warm rim light.
  const fg = ctx.createLinearGradient(0, TUNING.floorY, 0, H);
  fg.addColorStop(0, '#4a2c14');
  fg.addColorStop(0.12, '#3a2210');
  fg.addColorStop(1, '#1a0e05');
  ctx.fillStyle = fg;
  ctx.fillRect(0, TUNING.floorY, W, H - TUNING.floorY);
  ctx.strokeStyle = '#c98a3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, TUNING.floorY + 2);
  ctx.lineTo(W, TUNING.floorY + 2);
  ctx.stroke();
}

function paintVeins(ctx, state, time) {
  for (const v of state.veins) {
    const wob = Math.sin(time * 2 + v.wobble) * 2;
    // Rock lump the vein sits in: a big warm-brown boulder, bright amber
    // top rim, crack lines — the vein is gold IN rock, not a floating orb.
    const rg = ctx.createRadialGradient(v.x - v.r * 0.3, v.y - v.r * 0.4, v.r * 0.2, v.x, v.y, v.r * 1.35);
    rg.addColorStop(0, '#6b4423');
    rg.addColorStop(0.7, '#4a2c12');
    rg.addColorStop(1, '#2a180a');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + wob, v.r * 1.35, v.r * 1.1, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#e8a35c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + wob, v.r * 1.35, v.r * 1.1, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = '#1a0d04';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + wob, v.r * 1.35, v.r * 1.1, 0, 0, 6.29);
    ctx.stroke();
    // Crack lines across the lump.
    ctx.strokeStyle = 'rgba(26,13,4,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(v.x - v.r * 0.9, v.y - v.r * 0.3 + wob);
    ctx.lineTo(v.x - v.r * 0.3, v.y + v.r * 0.1 + wob);
    ctx.lineTo(v.x - v.r * 0.55, v.y + v.r * 0.6 + wob);
    ctx.moveTo(v.x + v.r * 0.7, v.y - v.r * 0.6 + wob);
    ctx.lineTo(v.x + v.r * 0.3, v.y - v.r * 0.1 + wob);
    ctx.stroke();
    // The ore itself: a bright nugget cluster with a glowing core.
    const og = ctx.createRadialGradient(v.core.x, v.core.y, 2, v.x, v.y, v.r * 0.52);
    og.addColorStop(0, '#fff3b0');
    og.addColorStop(0.35, v.ore.glow);
    og.addColorStop(0.75, v.ore.color);
    og.addColorStop(1, '#241608');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.ellipse(v.x, v.y + wob, v.r * 0.52, v.r * 0.42, 0.2, 0, 6.29);
    ctx.fill();
    // Core: the bright sweet spot a PERFECT DIG hits.
    const cg = ctx.createRadialGradient(v.core.x, v.core.y, 1, v.core.x, v.core.y, v.core.r + 8);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.5, '#ffe9a3');
    cg.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(v.core.x, v.core.y + wob, v.core.r + 8, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(v.core.x, v.core.y + wob, 6, 0, 6.29);
    ctx.fill();
    // Glints.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(v.x - v.r * 0.3, v.y - v.r * 0.28 + wob, 10, 3);
    ctx.fillRect(v.x + v.r * 0.15, v.y + v.r * 0.2 + wob, 8, 3);
    // HP pips under the vein.
    for (let i = 0; i < v.hpMax; i++) {
      ctx.fillStyle = i < v.hp ? '#ffd94d' : '#5d3d1e';
      ctx.beginPath();
      ctx.arc(v.x - (v.hpMax - 1) * 9 + i * 18, v.y + v.r * 1.28 + wob, 5, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#1a0d04';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function paintChunks(ctx, state) {
  for (const c of state.chunks) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.gold ? '#f2c14e' : '#c98a3f';
    ctx.strokeStyle = '#1a0d04';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 10;
    ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.8);
    ctx.strokeRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.8);
    ctx.restore();
  }
}

function paintDust(ctx, state) {
  for (const d of state.dust) {
    ctx.fillStyle = `rgba(190,150,90,${d.a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, 6.29);
    ctx.fill();
  }
}

function paintRocks(ctx, state) {
  for (const r of state.rocks) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    // Warm brown boulder, bright amber rim on top — never grey.
    const g = ctx.createRadialGradient(-r.size * 0.3, -r.size * 0.35, 4, 0, 0, r.size);
    g.addColorStop(0, '#8a5a30');
    g.addColorStop(0.6, '#5d3a1a');
    g.addColorStop(1, '#33200f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r.size, -r.size * 0.4);
    ctx.lineTo(-r.size * 0.4, -r.size);
    ctx.lineTo(r.size * 0.6, -r.size * 0.7);
    ctx.lineTo(r.size, 0);
    ctx.lineTo(r.size * 0.5, r.size * 0.8);
    ctx.lineTo(-r.size * 0.5, r.size * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8a35c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-r.size, -r.size * 0.4);
    ctx.lineTo(-r.size * 0.4, -r.size);
    ctx.lineTo(r.size * 0.6, -r.size * 0.7);
    ctx.stroke();
    // Crack across the face, so it reads as rock, not a flat polygon.
    ctx.strokeStyle = 'rgba(26,13,4,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r.size * 0.4, -r.size * 0.2);
    ctx.lineTo(0, r.size * 0.2);
    ctx.lineTo(r.size * 0.35, r.size * 0.55);
    ctx.stroke();
    ctx.strokeStyle = '#1a0d04';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r.size, -r.size * 0.4);
    ctx.lineTo(-r.size * 0.4, -r.size);
    ctx.lineTo(r.size * 0.6, -r.size * 0.7);
    ctx.lineTo(r.size, 0);
    ctx.lineTo(r.size * 0.5, r.size * 0.8);
    ctx.lineTo(-r.size * 0.5, r.size * 0.9);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function paintMole(ctx, state, time) {
  const mole = state.mole;
  if (!mole.active) return;
  const x = mole.x;
  const y = TUNING.floorY;
  const bob = mole.digging ? Math.sin(time * 14) * 4 : Math.sin(time * 2) * 2;
  // Telegraph: a soft red glow (not a hard rectangle) + a warning that
  // never runs off the right edge.
  if (mole.telegraphMs > 0 && !mole.digging) {
    const tg = ctx.createRadialGradient(x, y - 130, 10, x, y - 130, 220);
    tg.addColorStop(0, 'rgba(212,42,74,0.30)');
    tg.addColorStop(1, 'rgba(212,42,74,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(x - 220, y - 350, 440, 360);
    outlined(ctx, "HE'S DIGGING AT YOU — MOVE!", Math.min(x, 880), y - 268, 23, '#ff7a92', '#1a0d04', 5, 'center');
  }
  // Dirt mound he bursts from.
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 150, 26, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 120, 18, 0, Math.PI, 0);
  ctx.fill();
  // Body: big dark-brown fur, lighter belly, textured with short strokes.
  const bg = ctx.createRadialGradient(x - 40, y - 150, 20, x, y - 90, 150);
  bg.addColorStop(0, '#6b4423');
  bg.addColorStop(0.6, '#4a2c17');
  bg.addColorStop(1, '#2a180a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(x, y - 95 + bob, 118, 105, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#1a0d04';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Fur strokes.
  ctx.strokeStyle = 'rgba(138,90,48,0.55)';
  ctx.lineWidth = 2;
  const rng = mulberry32(41);
  for (let i = 0; i < 26; i++) {
    const a = rng() * 6.28;
    const rr2 = 60 + rng() * 45;
    const sx = x + Math.cos(a) * rr2;
    const sy = y - 95 + bob + Math.sin(a) * rr2 * 0.85;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rng() - 0.5) * 14, sy + 8 + rng() * 6);
    ctx.stroke();
  }
  // Belly.
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.ellipse(x, y - 55 + bob, 62, 52, 0, 0, 6.29);
  ctx.fill();
  // Crown: spiky gold, red gems — the king, not a cute mole.
  ctx.fillStyle = '#f2c14e';
  ctx.strokeStyle = '#1a0d04';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 62, y - 178 + bob);
  ctx.lineTo(x - 62, y - 214 + bob);
  ctx.lineTo(x - 30, y - 188 + bob);
  ctx.lineTo(x, y - 222 + bob);
  ctx.lineTo(x + 30, y - 188 + bob);
  ctx.lineTo(x + 62, y - 214 + bob);
  ctx.lineTo(x + 62, y - 178 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d42a4a';
  ctx.beginPath();
  ctx.arc(x, y - 196 + bob, 7, 0, 6.29);
  ctx.fill();
  // Angry brow shadow + glowing eyes.
  ctx.fillStyle = '#1a0d04';
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 150 + bob);
  ctx.lineTo(x - 8, y - 132 + bob);
  ctx.lineTo(x - 8, y - 146 + bob);
  ctx.lineTo(x - 58, y - 162 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 58, y - 150 + bob);
  ctx.lineTo(x + 8, y - 132 + bob);
  ctx.lineTo(x + 8, y - 146 + bob);
  ctx.lineTo(x + 58, y - 162 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.ellipse(x - 34, y - 136 + bob, 13, 8, -0.15, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 34, y - 136 + bob, 13, 8, 0.15, 0, 6.29);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a0d04';
  ctx.beginPath();
  ctx.arc(x - 32, y - 136 + bob, 4, 0, 6.29);
  ctx.arc(x + 32, y - 136 + bob, 4, 0, 6.29);
  ctx.fill();
  // Snout, pink nose, whiskers, buck teeth.
  ctx.fillStyle = '#7a4a28';
  ctx.beginPath();
  ctx.ellipse(x, y - 96 + bob, 34, 24, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#d42a4a';
  ctx.beginPath();
  ctx.ellipse(x, y - 108 + bob, 14, 9, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,150,0.8)';
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 26, y - 92 + bob + i * 6);
      ctx.lineTo(x + s * 66, y - 100 + bob + i * 9);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#fff8dc';
  ctx.strokeStyle = '#1a0d04';
  ctx.lineWidth = 2;
  rr(ctx, x - 22, y - 82 + bob, 18, 22, 4);
  ctx.fill();
  ctx.stroke();
  rr(ctx, x + 4, y - 82 + bob, 18, 22, 4);
  ctx.fill();
  ctx.stroke();
  // Digging claws.
  ctx.fillStyle = '#3a2410';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * 96, y - 30 + bob, 26, 18, s * 0.5, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 96 + i * 12, y - 40 + bob);
      ctx.lineTo(x + s * 112 + i * 12, y - 62 + bob);
      ctx.lineTo(x + s * 100 + i * 12, y - 36 + bob);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#3a2410';
  }
  // Boss HP pips + phase label.
  const px = x - 70;
  for (let i = 0; i < mole.hpMax; i++) {
    ctx.fillStyle = i < mole.hp ? '#ffd94d' : '#3a2410';
    ctx.beginPath();
    ctx.arc(px + i * 20, y - 236 + bob, 7, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#1a0d04';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function paintMiner(ctx, state, time) {
  const m = state.miner;
  const x = m.x;
  const y = TUNING.floorY;
  const dir = m.dir;
  const walking = m.moving ? Math.sin(time * 12) * 4 : 0;
  // Lamp glow around the miner.
  const lg = ctx.createRadialGradient(x, y - 120, 10, x, y - 120, 190);
  lg.addColorStop(0, 'rgba(255,196,90,0.28)');
  lg.addColorStop(1, 'rgba(255,196,90,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(x - 190, y - 310, 380, 380);
  // Swing arc trail — thick gold, unmistakable.
  if (m.swinging) {
    const p = m.swingMs / 240;
    ctx.strokeStyle = `rgba(255,217,77,${0.7 * (1 - p)})`;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(x, y - 110, 125, dir === 1 ? -1.2 : Math.PI + 0.2, dir === 1 ? 0.6 : Math.PI - 0.6);
    ctx.stroke();
  }
  // Legs + boots.
  ctx.fillStyle = '#3a2410';
  rr(ctx, x - 26, y - 62 + Math.abs(walking), 20, 52, 7);
  ctx.fill();
  rr(ctx, x + 6, y - 62 - Math.abs(walking), 20, 52, 7);
  ctx.fill();
  ctx.fillStyle = '#241608';
  rr(ctx, x - 30, y - 16, 28, 16, 5);
  ctx.fill();
  rr(ctx, x + 4, y - 16, 28, 16, 5);
  ctx.fill();
  // Body: orange jacket, belt, warm highlight.
  ctx.fillStyle = '#e86a2a';
  ctx.strokeStyle = '#1a0d04';
  ctx.lineWidth = 3;
  rr(ctx, x - 32, y - 138, 64, 82, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff8a3d';
  rr(ctx, x - 32, y - 138, 64, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(x - 32, y - 92, 64, 12);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 6, y - 92, 12, 12);
  // Head + helmet + lamp.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x + dir * 4, y - 158, 24, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#1a0d04';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x + dir * 4, y - 164, 26, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x + dir * 4, y - 178, 7, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(x + dir * 4, y - 178, 3.5, 0, 6.29);
  ctx.fill();
  // Eye (determined, looking the swing way).
  ctx.fillStyle = '#1a0d04';
  ctx.beginPath();
  ctx.arc(x + dir * 12, y - 158, 3.5, 0, 6.29);
  ctx.fill();
  // Pickaxe arm + pickaxe — big, warm steel, clearly in both hands.
  const ang = m.swinging ? -1.5 + (m.swingMs / 240) * 2.4 : -0.5;
  const hx = x + dir * 34;
  const hy = y - 118;
  // Leading arm reaches to the handle.
  ctx.strokeStyle = '#e86a2a';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x + dir * 18, y - 122);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(dir === 1 ? ang : -ang);
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(dir * 84, -24);
  ctx.stroke();
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(dir * 84, -24);
  ctx.quadraticCurveTo(dir * 122, -46, dir * 128, -8);
  ctx.stroke();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(dir * 84, -24);
  ctx.quadraticCurveTo(dir * 122, -46, dir * 128, -8);
  ctx.stroke();
  ctx.restore();
  // Free arm.
  ctx.strokeStyle = '#e86a2a';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x - dir * 20, y - 120);
  ctx.lineTo(x - dir * 44, y - 84);
  ctx.stroke();
}

function paintPopups(ctx, state) {
  for (const p of state.popups) {
    const a = Math.min(1, p.ms / 400);
    ctx.globalAlpha = a;
    outlined(ctx, p.text, p.x, p.y, 26, p.color, '#1a0d04', 6, 'center');
    ctx.globalAlpha = 1;
  }
}

function paintGoldRush(ctx, time) {
  const a = 0.10 + 0.05 * Math.sin(time * 8);
  ctx.fillStyle = `rgba(255,190,60,${a})`;
  ctx.fillRect(0, 0, W, H);
  outlined(ctx, 'GOLD RUSH — ALL GOLD x2', 640, 64, 30, '#ffd94d', '#1a0d04', 6, 'center');
}

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,10,4,0.72)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#c98a3f';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function paintHud(ctx, state, shot) {
  if (shot === 'gameover') return;
  // Top-left: SCORE big, BEST small.
  hudPanel(ctx, 18, 14, 300, 74);
  text(ctx, 'SCORE', 34, 38, 15, '#c98a3f', 'left', 800);
  outlined(ctx, fmt(state.score), 34, 72, 34, '#ffd94d', '#1a0d04', 5);
  text(ctx, `BEST ${fmt(state.best)}`, 196, 38, 15, '#e8c98a', 'left', 700);
  // Top-center: SHAFT + progress.
  hudPanel(ctx, 470, 14, 340, 74);
  text(ctx, `SHAFT ${state.shaft} OF ${TUNING.totalShafts}`, 640, 44, 22, '#ffe9a3', 'center', 800);
  ctx.fillStyle = '#3a2410';
  rr(ctx, 500, 58, 280, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  rr(ctx, 500, 58, 280 * (state.shaft / TUNING.totalShafts), 12, 6);
  ctx.fill();
  // Top-right: DEPTH big + lives as pickaxes.
  hudPanel(ctx, 962, 14, 300, 74);
  text(ctx, 'DEPTH', 978, 38, 15, '#c98a3f', 'left', 800);
  outlined(ctx, `${fmt(state.depthM)} M`, 978, 72, 34, '#ffd94d', '#1a0d04', 5);
  for (let i = 0; i < state.livesMax; i++) {
    const lx = 1184 - i * 32;
    const ly = 36;
    ctx.strokeStyle = i < state.lives ? '#e8dcc0' : '#5d3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly + 9);
    ctx.lineTo(lx, ly - 8);
    ctx.lineTo(lx + 11, ly + 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx, ly - 8);
    ctx.lineTo(lx, ly + 14);
    ctx.stroke();
  }
  // Bottom-left: the ONE verb counter.
  hudPanel(ctx, 18, 726, 330, 56);
  text(ctx, `PERFECT DIGS ${state.perfectDigs}  ·  CHAIN x${state.multiplier}`, 34, 762, 22, '#ffe9a3', 'left', 800);
  // Bottom-center, small: the verb line.
  outlined(ctx, 'DIG DEEP — GOLD PAYS x6', 640, 768, 24, '#ffd94d', '#1a0d04', 5, 'center');
  // Bottom-right: LAMP. Row 1: label + %; row 2: bar + timer.
  hudPanel(ctx, 1012, 726, 250, 56);
  text(ctx, 'LAMP', 1028, 748, 14, '#c98a3f', 'left', 800);
  text(ctx, `${Math.round(state.lamp)}%`, 1246, 748, 15, '#ffd94d', 'right', 800);
  ctx.fillStyle = '#3a2410';
  rr(ctx, 1028, 758, 118, 13, 6);
  ctx.fill();
  ctx.fillStyle = state.lamp > 30 ? '#ffd94d' : '#d42a4a';
  rr(ctx, 1028, 758, 118 * (state.lamp / 100), 13, 6);
  ctx.fill();
  const mm = Math.floor(state.timerSec / 60);
  const ss = String(Math.floor(state.timerSec % 60)).padStart(2, '0');
  text(ctx, `${mm}:${ss}`, 1246, 774, 19, '#ffe9a3', 'right', 800);
  // Boss strip when the Mole King is in.
  if (state.mole.active) {
    hudPanel(ctx, 470, 100, 340, 52);
    text(ctx, `MOLE KING — PHASE ${state.mole.phase}/${state.mole.hpMax === 9 ? 3 : 3}`, 640, 124, 19, '#ff9a7a', 'center', 800);
    for (let i = 0; i < state.mole.hpMax; i++) {
      ctx.fillStyle = i < state.mole.hp ? '#ffd94d' : '#3a2410';
      ctx.beginPath();
      ctx.arc(500 + i * 38, 140, 6, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#1a0d04';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function paintLampDark(ctx, state) {
  // The lamp dying closes the dark in from the edges.
  const dark = (100 - state.lamp) / 100;
  if (dark <= 0.05) return;
  const g = ctx.createRadialGradient(640, 400, 200, 640, 400, 760);
  g.addColorStop(0, 'rgba(10,5,2,0)');
  g.addColorStop(1, `rgba(10,5,2,${0.55 * dark})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function paintDecision(ctx, state) {
  ctx.fillStyle = 'rgba(12,6,2,0.72)';
  ctx.fillRect(0, 0, W, H);
  outlined(ctx, 'SHAFT CLEAR — PICK 1 OF 3', 640, 170, 44, '#ffd94d', '#1a0d04', 7, 'center');
  text(ctx, `SHAFT ${state.shaft} CLEARED  ·  DEPTH ${fmt(state.depthM)} M  ·  SCORE ${fmt(state.score)}`, 640, 212, 22, '#e8c98a', 'center', 700);
  const cw = 300;
  const gap = 30;
  const x0 = 640 - (cw * 3 + gap * 2) / 2;
  PICKS.forEach((p, i) => {
    const x = x0 + i * (cw + gap);
    const y = 260;
    ctx.fillStyle = i === state.pickIndex ? 'rgba(90,58,20,0.95)' : 'rgba(32,18,6,0.92)';
    rr(ctx, x, y, cw, 260, 14);
    ctx.fill();
    ctx.strokeStyle = i === state.pickIndex ? '#ffd94d' : '#c98a3f';
    ctx.lineWidth = i === state.pickIndex ? 4 : 2;
    ctx.stroke();
    text(ctx, `[${p.key}]`, x + cw / 2, y + 52, 22, '#c98a3f', 'center', 800);
    outlined(ctx, p.name, x + cw / 2, y + 108, 27, '#ffe9a3', '#1a0d04', 5, 'center');
    ctx.fillStyle = '#e8c98a';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, p.desc, x + cw / 2, y + 150, cw - 36, 26);
    text(ctx, p.cost, x + cw / 2, y + 232, 18, '#ffd94d', 'center', 800);
  });
  text(ctx, 'PRESS 1 / 2 / 3 — THE MINE WAITS FOR NO ONE', 640, 590, 20, '#e8c98a', 'center', 700);
}

function wrapText(ctx, s, x, y, maxW, lh) {
  const words = s.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}

function paintGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(12,6,2,0.78)';
  ctx.fillRect(0, 0, W, H);
  outlined(ctx, 'CAVE-IN', 640, 118, 60, '#ff7a92', '#1a0d04', 8, 'center');
  text(ctx, state.deathCause || 'THE MOLE KING GOT YOU', 640, 156, 23, '#e8c98a', 'center', 700);
  text(ctx, 'FINAL SCORE', 640, 198, 18, '#c98a3f', 'center', 800);
  outlined(ctx, fmt(state.score), 640, 254, 54, '#ffd94d', '#1a0d04', 7, 'center');
  text(ctx, `BEST ${fmt(state.best)}  ·  RUNS ${state.runs}  ·  SHAFT ${state.shaft} OF 60  ·  DEPTH ${fmt(state.depthM)} M`, 640, 288, 19, '#e8c98a', 'center', 700);
  // The proof ledger — rows sum to the score exactly.
  const lx = 400;
  const lw = 480;
  const boxTop = 312;
  ctx.fillStyle = 'rgba(32,18,6,0.9)';
  rr(ctx, lx - 24, boxTop, lw + 48, 284, 12);
  ctx.fill();
  ctx.strokeStyle = '#c98a3f';
  ctx.lineWidth = 2;
  ctx.stroke();
  let y = boxTop + 28;
  text(ctx, 'LEDGER', lx, y, 18, '#c98a3f', 'left', 800);
  y += 30;
  for (const row of LEDGER) {
    text(ctx, row.label, lx, y, 20, '#ffe9a3', 'left', 700);
    text(ctx, fmt(row.value), lx + lw, y, 20, '#ffe9a3', 'right', 800);
    y += 28;
  }
  ctx.strokeStyle = '#c98a3f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, y - 12);
  ctx.lineTo(lx + lw, y - 12);
  ctx.stroke();
  text(ctx, 'TOTAL', lx, y + 14, 21, '#ffd94d', 'left', 800);
  text(ctx, fmt(LEDGER_TOTAL), lx + lw, y + 14, 21, '#ffd94d', 'right', 800);
  text(ctx, `WITHOUT PERFECT DIGS: ${fmt(WITHOUT_PERFECT)}`, 640, y + 50, 18, '#c98a3f', 'center', 700);
  // Ore codex row — twelve kinds, counts sum to ORE 96.
  const cy = y + 92;
  text(ctx, 'ORE CODEX', 640, cy, 16, '#c98a3f', 'center', 800);
  let cx = 640 - (ORES.length * 52) / 2;
  for (const ore of ORES) {
    ctx.fillStyle = ore.color;
    ctx.beginPath();
    ctx.arc(cx + 14, cy + 22, 11, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#1a0d04';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = ore.glow;
    ctx.beginPath();
    ctx.arc(cx + 11, cy + 19, 4, 0, 6.29);
    ctx.fill();
    text(ctx, String(ore.count), cx + 14, cy + 46, 15, '#ffe9a3', 'center', 800);
    text(ctx, ore.kind.slice(0, 4), cx + 14, cy + 64, 11, '#c98a3f', 'center', 700);
    cx += 52;
  }
  text(ctx, 'PRESS R TO DIG AGAIN', 640, cy + 98, 20, '#e8c98a', 'center', 700);
}
