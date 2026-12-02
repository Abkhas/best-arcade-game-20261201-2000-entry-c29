// MOTHERLODE — staging the four screenshots.
//
// A shot is a URL, not a special build: ?shot=cover|decision|gameover|
// moleking&seed=91 paints one fixed frame of the staged save state and
// stops. The frame is a pure function of the seed and the shot name, so two
// renders of the same shot are byte-identical (cover-freeze), and the live
// game paints the same code path with a running clock.
//
//   ?shot=cover&seed=91      live play, SHAFT 28, mid-swing on a gold core
//   ?shot=decision&seed=91   SHAFT CLEAR — PICK 1 OF 3
//   ?shot=gameover&seed=91   GAME OVER — CAVE-IN + proof ledger
//   ?shot=moleking&seed=91   boss fight, MOLE KING PHASE 2/3, telegraph live

import { stageSaveState } from './world.js';
import { paint } from './render.js';

export const SHOTS = {
  cover: { file: '01-cover.jpg', query: '?shot=cover&seed=91' },
  decision: { file: '02-decision.jpg', query: '?shot=decision&seed=91' },
  gameover: { file: '03-gameover.jpg', query: '?shot=gameover&seed=91' },
  moleking: { file: '04-moleking.jpg', query: '?shot=moleking&seed=91' },
};

export function readShotQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot') || 'live';
  const seed = Number(params.get('seed') || '91');
  return { shot, seed: Number.isFinite(seed) ? seed : 91 };
}

// Paint one staged shot, once, and say when it is ready. The state is the
// canonical save state, tuned per shot: the decision screen opens the pick
// cards, the game-over screen ends the run with its cause, the mole-king
// screen puts the boss in his digging telegraph.
export function paintShot(ctx, search) {
  const { shot, seed } = readShotQuery(search);
  const state = stageSaveState(seed);
  const opts = { shot, seed, time: 0 };
  if (shot === 'decision') {
    state.screen = 'decision';
    state.decision = true;
    state.pickIndex = 0;
  } else if (shot === 'gameover') {
    state.screen = 'gameover';
    state.dead = true;
    state.deathCause = 'CAVE-IN — THE MOLE KING GOT YOU';
  } else if (shot === 'moleking') {
    state.mole.active = true;
    state.mole.x = 980;
    state.mole.hp = 5;
    state.mole.phase = 2;
    state.mole.telegraphMs = 1200;
    state.mole.digging = false;
    state.miner.x = 420;
    state.miner.dir = 1;
    state.rocks = [
      { x: 700, y: 300, vy: 260, size: 36, spin: 0.5, rot: 0.4 },
      { x: 240, y: 180, vy: 240, size: 28, spin: -0.4, rot: 0.2 },
    ];
  }
  paint(ctx, state, opts);
  // The screenshot harness waits for this flag before capturing.
  window.__shotReady = true;
  window.__shotName = shot;
  return state;
}
