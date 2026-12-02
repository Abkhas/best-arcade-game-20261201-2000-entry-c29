// MOTHERLODE — tuning, the frozen save state, and the proof ledger.
//
// The save state is FROZEN: every number below is the one the four shots
// show, and the ledger sums to the score exactly (verified by sim.mjs).
// Depth is shaft x 43 m: shaft 28 is 1,204 m down. The ore codex counts
// sum to ORE 96. Do not change a number here without re-verifying the sums.

export const TUNING = {
  width: 1280,
  height: 800,
  floorY: 668,
  minerSpeed: 340,
  swingMs: 240,
  swingArc: 150,
  swingReach: 170,
  rockFallMs: 2600,
  lampDrainPerSec: 0.55,
  goldRushPerfects: 6,
  goldRushMs: 10000,
  molePhases: 3,
  depthPerShaft: 43,
  totalShafts: 60,
};

export const ORES = [
  { kind: 'COAL', color: '#3a2c22', glow: '#6b4a2f', value: 50, count: 21 },
  { kind: 'COPPER', color: '#b87333', glow: '#e8a35c', value: 120, count: 18 },
  { kind: 'IRON', color: '#8a6f5c', glow: '#c9a582', value: 180, count: 15 },
  { kind: 'SILVER', color: '#c8c8d0', glow: '#ffffff', value: 260, count: 12 },
  { kind: 'GOLD', color: '#f2c14e', glow: '#ffe9a3', value: 400, count: 9 },
  { kind: 'EMERALD', color: '#2fae6e', glow: '#7ce8ae', value: 520, count: 6 },
  { kind: 'RUBY', color: '#d42a4a', glow: '#ff7a92', value: 640, count: 5 },
  { kind: 'SAPPHIRE', color: '#2a6fd4', glow: '#7ab2ff', value: 720, count: 4 },
  { kind: 'DIAMOND', color: '#bdefff', glow: '#ffffff', value: 900, count: 3 },
  { kind: 'MITHRIL', color: '#9fe8d8', glow: '#d8fff4', value: 1200, count: 2 },
  { kind: 'OBSIDIAN', color: '#241a30', glow: '#7a4fd0', value: 1500, count: 1 },
  { kind: 'MOTHERLODE', color: '#ffd94d', glow: '#fff3b0', value: 5000, count: 0 },
];

// The staged save state every shot paints from. One consistent run.
export const SAVE = {
  shaft: 28,
  shaftsTotal: 60,
  depthM: 1204,
  score: 142600,
  best: 148200,
  runs: 71,
  lives: 3,
  livesMax: 3,
  ore: 96,
  gold: 18400,
  multiplier: 18,
  perfectDigs: 12,
  chain: 22600,
  bossHp: 5,
  bossHpMax: 8,
  bossPhase: 2,
  bossPhases: 3,
  lamp: 68,
  timerSec: 72,
  goldRush: false,
};

// The game-over proof ledger. Rows sum to SAVE.score exactly:
// 38,400 + 29,700 + 24,800 + 19,600 + 14,200 + 9,500 + 6,400 = 142,600.
export const LEDGER = [
  { label: 'GOLD VEINS', value: 38400 },
  { label: 'PERFECT DIGS', value: 29700 },
  { label: 'ORE HAUL', value: 24800 },
  { label: 'DEPTH BONUS', value: 19600 },
  { label: 'BOSS DAMAGE', value: 14200 },
  { label: 'CAVE-IN DODGES', value: 9500 },
  { label: 'GOLD RUSH', value: 6400 },
];
export const LEDGER_TOTAL = 142600;
export const WITHOUT_PERFECT = 112900; // 142,600 - 29,700

// The three upgrade picks on the decision screen (shaft clear).
export const PICKS = [
  { key: '1', name: 'BIGGER PICK', desc: '+2 DIG DAMAGE — veins break in one swing', cost: 'FREE' },
  { key: '2', name: 'LAMP OIL +30', desc: 'Refills the lamp — the dark stays back', cost: 'FREE' },
  { key: '3', name: 'GOLD MAGNET 8s', desc: 'Gold flies to the cart — no chasing chunks', cost: 'FREE' },
];

export function fmt(n) {
  return n.toLocaleString('en-US');
}
