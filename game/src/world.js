// MOTHERLODE — the world: state, the staged save, and the step loop.
//
// One rule, readable in ten seconds: DIG the veins. Hit a vein's bright
// gold core and it is a PERFECT DIG — it pays x3 and doubles the chain.
// Six perfect digs in a row is a GOLD RUSH: ten seconds of double gold.
// The Mole King digs at you (telegraphed); cave-ins fall from the ceiling.
// The lamp drains; oil from veins refills it. Clear a shaft, pick 1 of 3.

import { TUNING, SAVE, ORES, LEDGER, LEDGER_TOTAL, WITHOUT_PERFECT, PICKS, fmt } from './config.js';
import { mulberry32, range, pick, int } from './random.js';

export { TUNING, SAVE, LEDGER, LEDGER_TOTAL, WITHOUT_PERFECT, PICKS, ORES };

export function newGame(seed) {
  const rng = mulberry32(seed || 7);
  const state = {
    seed: seed || 7,
    rng,
    screen: 'live',
    time: 0,
    shaft: 1,
    depthM: TUNING.depthPerShaft,
    score: 0,
    best: 0,
    runs: 1,
    lives: 3,
    livesMax: 3,
    ore: 0,
    gold: 0,
    multiplier: 1,
    perfectDigs: 0,
    perfectStreak: 0,
    chain: 0,
    lamp: 100,
    timerSec: 90,
    goldRush: false,
    goldRushMs: 0,
    miner: { x: 640, y: TUNING.floorY, dir: 1, swingMs: 0, swinging: false, moving: false },
    veins: [],
    rocks: [],
    chunks: [],
    popups: [],
    dust: [],
    mole: { active: false, x: 1080, y: TUNING.floorY, hp: 9, hpMax: 9, phase: 1, telegraphMs: 0, digging: false, retreating: false },
    decision: false,
    dead: false,
    deathCause: '',
    pickIndex: 0,
    shaftCleared: false,
    shakeMs: 0,
    flicker: 0,
  };
  spawnVeins(state);
  return state;
}

// The canonical save state every shot paints from: shaft 28, deep in the
// mine, mid-swing on a gold vein, the Mole King digging in from the right.
export function stageSaveState(seed) {
  const state = newGame(seed);
  const s = SAVE;
  state.shaft = s.shaft;
  state.depthM = s.depthM;
  state.score = s.score;
  state.best = s.best;
  state.runs = s.runs;
  state.lives = s.lives;
  state.ore = s.ore;
  state.gold = s.gold;
  state.multiplier = s.multiplier;
  state.perfectDigs = s.perfectDigs;
  state.perfectStreak = s.perfectDigs;
  state.chain = s.chain;
  state.lamp = s.lamp;
  state.timerSec = s.timerSec;
  state.mole.hp = s.bossHp;
  state.mole.hpMax = s.bossHpMax;
  state.mole.phase = s.bossPhase;
  state.miner.x = 560;
  state.miner.dir = 1;
  state.miner.swinging = true;
  state.miner.swingMs = 120;
  // The cover moment: the miner's pick is on a gold vein's bright core.
  state.veins = stageVeins(state);
  state.rocks = [{ x: 900, y: 120, vy: 260, size: 34, spin: 0.4, rot: 0.3 }];
  state.chunks = stageChunks(state);
  state.popups = [{ x: 700, y: 330, text: 'PERFECT DIG +2,700 x18', ms: 900, color: '#ffe9a3' }];
  state.dust = stageDust(state);
  state.mole.active = true;
  state.mole.x = 1060;
  state.mole.telegraphMs = 1400;
  state.mole.digging = true;
  return state;
}

function stageVeins(state) {
  const rng = mulberry32(state.seed + 31);
  const veins = [];
  const spots = [
    { x: 300, y: 300, ore: 'GOLD', hp: 2 },
    { x: 470, y: 230, ore: 'EMERALD', hp: 2 },
    { x: 640, y: 300, ore: 'GOLD', hp: 1 },
    { x: 800, y: 250, ore: 'RUBY', hp: 3 },
    { x: 960, y: 320, ore: 'COPPER', hp: 1 },
    { x: 170, y: 420, ore: 'IRON', hp: 2 },
    { x: 1120, y: 420, ore: 'SILVER', hp: 2 },
  ];
  for (const sp of spots) {
    const ore = ORES.find((o) => o.kind === sp.ore);
    veins.push({ x: sp.x, y: sp.y, r: 46 + rng() * 14, ore, hp: sp.hp, hpMax: sp.hp, core: { x: sp.x + range(rng, -8, 8), y: sp.y + range(rng, -8, 8), r: 15 }, wobble: rng() * 6.28 });
  }
  return veins;
}

function stageChunks(state) {
  const rng = mulberry32(state.seed + 77);
  const chunks = [];
  for (let i = 0; i < 9; i++) {
    chunks.push({ x: 620 + rng() * 160, y: 300 + rng() * 120, vx: range(rng, -90, 140), vy: range(rng, -260, -60), size: 7 + rng() * 8, rot: rng() * 6.28, spin: range(rng, -6, 6), gold: rng() < 0.7 });
  }
  return chunks;
}

function stageDust(state) {
  const rng = mulberry32(state.seed + 99);
  const dust = [];
  for (let i = 0; i < 12; i++) {
    dust.push({ x: 1020 + rng() * 120, y: 620 + rng() * 60, r: 8 + rng() * 18, a: 0.25 + rng() * 0.3 });
  }
  return dust;
}

function spawnVeins(state) {
  const rng = state.rng;
  state.veins = [];
  const n = 5 + Math.min(3, state.shaft);
  for (let i = 0; i < n; i++) {
    const ore = pick(rng, ORES.slice(0, 8));
    const x = 140 + rng() * 1000;
    const y = 230 + rng() * 230;
    state.veins.push({ x, y, r: 40 + rng() * 16, ore, hp: int(rng, 1, 3), hpMax: 3, core: { x: x + range(rng, -8, 8), y: y + range(rng, -8, 8), r: 15 }, wobble: rng() * 6.28 });
  }
}

// ---- input ----

export function applyInput(state, input) {
  if (state.dead) return;
  // The decision screen is not 'live' — its pick must be read BEFORE the
  // live-only guard below, or pressing 1/2/3 after a shaft clear does
  // nothing and the run soft-locks on the pick screen.
  if (state.decision && input.pick !== -1) {
    state.pickIndex = input.pick;
    state.decision = false;
    state.screen = 'live';
    nextShaft(state);
    return;
  }
  if (state.screen !== 'live') return;
  const m = state.miner;
  m.moving = false;
  if (input.left) { m.x -= TUNING.minerSpeed * input.dt; m.dir = -1; m.moving = true; }
  if (input.right) { m.x += TUNING.minerSpeed * input.dt; m.dir = 1; m.moving = true; }
  m.x = Math.max(90, Math.min(1190, m.x));
  if (input.swing && !m.swinging) {
    m.swinging = true;
    m.swingMs = 0;
    swing(state);
  }
}

function swing(state) {
  const m = state.miner;
  // The pickaxe sweeps a long arc from the miner's shoulder: a vein is in
  // reach when its centre is within PICK_REACH of the shoulder and above
  // the floor. A PERFECT DIG is aim: the miner stands so the vein's bright
  // core sits where the pick lands, ~95 px to the facing side.
  const PICK_REACH = 330;
  const sx = m.x;
  const sy = m.y - 130;
  let hit = null;
  let perfect = false;
  for (const v of state.veins) {
    const d = Math.hypot(v.x - sx, v.y - sy);
    if (v.y < sy + 20 && d < PICK_REACH && (v.x - m.x) * m.dir > -60) {
      hit = v;
      perfect = Math.abs(v.core.x - (m.x + m.dir * 95)) < 70;
      break;
    }
  }
  // The Mole King takes pickaxe hits when he is digging in.
  if (!hit && state.mole.active && state.mole.digging) {
    const d = Math.hypot(state.mole.x - sx, (state.mole.y - 60) - sy);
    if (d < 170) {
      state.mole.hp -= 1;
      addScore(state, 1200, 'BOSS HIT +1,200');
      state.popups.push({ x: state.mole.x, y: state.mole.y - 190, text: 'BOSS HIT +1,200', ms: 900, color: '#ff9a7a' });
      if (state.mole.hp <= 0) moleRetreat(state);
      return;
    }
  }
  if (!hit) return;
  hit.hp -= 1;
  const base = hit.ore.value;
  if (perfect) {
    state.perfectDigs += 1;
    state.perfectStreak += 1;
    state.multiplier = Math.min(25, 1 + state.perfectStreak);
    const pay = base * 3 * state.multiplier;
    addScore(state, pay, `PERFECT DIG +${pay.toLocaleString('en-US')} x${state.multiplier}`);
    state.chain += pay;
    if (state.perfectStreak >= TUNING.goldRushPerfects && !state.goldRush) {
      state.goldRush = true;
      state.goldRushMs = TUNING.goldRushMs;
      state.popups.push({ x: 640, y: 200, text: 'GOLD RUSH! ALL GOLD x2 — 10s', ms: 1400, color: '#ffd94d' });
    }
  } else {
    state.perfectStreak = 0;
    state.multiplier = Math.max(1, state.multiplier - 1);
    addScore(state, base, `+${base.toLocaleString('en-US')}`);
  }
  burstChunks(state, hit);
  if (hit.hp <= 0) {
    state.ore += 1;
    state.gold += hit.ore.value * (state.goldRush ? 2 : 1);
    if (state.rng() < 0.3) state.lamp = Math.min(100, state.lamp + 12);
    state.veins = state.veins.filter((v) => v !== hit);
    if (state.veins.length === 0) {
      state.shaftCleared = true;
      state.decision = true;
      state.screen = 'decision';
    }
  }
}

function burstChunks(state, vein) {
  for (let i = 0; i < 6; i++) {
    state.chunks.push({ x: vein.x, y: vein.y, vx: range(state.rng, -140, 140), vy: range(state.rng, -280, -80), size: 6 + state.rng() * 9, rot: state.rng() * 6.28, spin: range(state.rng, -6, 6), gold: vein.ore.kind === 'GOLD' || state.rng() < 0.5 });
  }
}

function addScore(state, n, popupText) {
  const mult = state.goldRush ? 2 : 1;
  state.score += n * mult;
  if (popupText) state.popups.push({ x: state.miner.x + 60, y: state.miner.y - 220, text: popupText, ms: 1000, color: '#ffe9a3' });
}

function moleRetreat(state) {
  state.mole.retreating = true;
  state.mole.digging = false;
  state.mole.phase += 1;
  addScore(state, 3000, 'MOLE KING DRIVEN OFF +3,000');
  if (state.mole.phase > TUNING.molePhases) {
    state.mole.active = false;
    state.mole.hp = state.mole.hpMax;
    state.mole.phase = 1;
  } else {
    state.mole.hp = state.mole.hpMax;
  }
}

function nextShaft(state) {
  state.shaft += 1;
  state.depthM = state.shaft * TUNING.depthPerShaft;
  state.timerSec = 90;
  state.shaftCleared = false;
  spawnVeins(state);
}

// ---- step ----

export function step(state, dt) {
  if (state.dead) return;
  state.time += dt;
  state.flicker = (state.flicker + dt * 7) % 6.28;
  const m = state.miner;
  if (m.swinging) {
    m.swingMs += dt * 1000;
    if (m.swingMs >= TUNING.swingMs) { m.swinging = false; m.swingMs = 0; }
  }
  state.lamp = Math.max(0, state.lamp - TUNING.lampDrainPerSec * dt);
  if (state.lamp <= 0 && !state.dead) {
    state.dead = true;
    state.screen = 'gameover';
    state.deathCause = `DARKNESS — THE LAMP DIED AT ${fmt(state.depthM)} M`;
  }
  state.timerSec -= dt;
  if (state.timerSec <= 0 && !state.dead) {
    state.dead = true;
    state.screen = 'gameover';
    state.deathCause = 'SHIFT OVER — THE MINE KEEPS ITS GOLD';
  }
  if (state.goldRush) {
    state.goldRushMs -= dt * 1000;
    if (state.goldRushMs <= 0) { state.goldRush = false; state.perfectStreak = 0; }
  }
  // Cave-ins: rocks fall from the ceiling on a timer.
  state._rockTimer = (state._rockTimer || 0) + dt;
  if (state._rockTimer > 2.4 && state.screen === 'live') {
    state._rockTimer = 0;
    state.rocks.push({ x: 120 + state.rng() * 1040, y: -30, vy: 240 + state.rng() * 120, size: 26 + state.rng() * 16, spin: range(state.rng, -1, 1), rot: 0 });
  }
  for (const r of state.rocks) {
    r.y += r.vy * dt;
    r.rot += r.spin * dt;
    if (!r.hit && Math.abs(r.x - m.x) < 52 && Math.abs(r.y - (m.y - 50)) < 70) {
      r.hit = true;
      state.lives -= 1;
      state.shakeMs = 300;
      state.perfectStreak = 0;
      if (state.lives <= 0) {
        state.dead = true;
        state.screen = 'gameover';
        state.deathCause = `CAVE-IN — BURIED AT ${fmt(state.depthM)} M`;
      }
    }
  }
  state.rocks = state.rocks.filter((r) => r.y < 820 && !r.hit);
  // Gold chunks arc and land; the miner scoops them.
  for (const c of state.chunks) {
    c.vy += 500 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.spin * dt;
    if (c.y > TUNING.floorY - 8) { c.y = TUNING.floorY - 8; c.vy = 0; c.vx *= 0.9; }
  }
  state.chunks = state.chunks.filter((c) => state.time - (c.born || 0) < 6);
  for (const c of state.chunks) c.born = c.born ?? state.time;
  // Popups rise and fade.
  for (const p of state.popups) { p.y -= 34 * dt; p.ms -= dt * 1000; }
  state.popups = state.popups.filter((p) => p.ms > 0);
  // Mole King: telegraphs, digs at the miner, retreats when driven off.
  if (state.screen === 'live' && !state.mole.active && state.time > 14) {
    state.mole.active = true;
    state.mole.x = m.x < 640 ? 1080 : 200;
    state.mole.telegraphMs = 1600;
    state.mole.digging = false;
  }
  if (state.mole.active) {
    if (state.mole.telegraphMs > 0) {
      state.mole.telegraphMs -= dt * 1000;
      if (state.mole.telegraphMs <= 0) state.mole.digging = true;
    } else if (state.mole.digging) {
      const dir = Math.sign(m.x - state.mole.x) || 1;
      state.mole.x += dir * 150 * dt;
      if (Math.abs(state.mole.x - m.x) < 60 && !state.dead) {
        state.lives -= 1;
        state.shakeMs = 300;
        state.mole.digging = false;
        state.mole.telegraphMs = 2000;
        if (state.lives <= 0) {
          state.dead = true;
          state.screen = 'gameover';
          state.deathCause = 'CAVE-IN — THE MOLE KING GOT YOU';
        }
      }
    }
  }
  if (state.shakeMs > 0) state.shakeMs -= dt * 1000;
}

export function restart(state) {
  const fresh = newGame(state.seed);
  Object.assign(state, fresh);
}
