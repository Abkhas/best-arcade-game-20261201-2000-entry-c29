// MOTHERLODE — boot and the 60 fps loop.
//
// The loop is deliberately plain: read input, step the world, paint the
// world, every 1/60 s. No loading, no menu between the player and the mine:
// R restarts instantly from any screen, and the first frame answers the
// first keypress.

import { applyInput, newGame, restart, step } from './world.js';
import { paint } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { paintShot, readShotQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  canvas.width = 1280;
  canvas.height = 800;
}

const input = createInput();
const audio = createAudio();
let state = newGame(7);
// Debug handle for the headless playtest: read-only live state.
window.__motherlode = { get state() { return state; } };
let paused = false;
let lastTime = 0;
let shotMode = false;

function announce(text) {
  if (status) status.textContent = text;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  if (!shotMode && !paused) {
    const inp = input.read(dt);
    if (inp.restart) {
      restart(state);
      announce('New run — shaft 1, depth 43 metres.');
    } else {
      if (inp.swing) audio.swing();
      applyInput(state, inp);
      step(state, dt);
      if (state.goldRush && !state._rushAnnounced) {
        state._rushAnnounced = true;
        audio.rush();
      }
      if (!state.goldRush) state._rushAnnounced = false;
      if (state.dead && !state._deathAnnounced) {
        state._deathAnnounced = true;
        audio.death();
        announce(`Game over — ${state.deathCause}. Final score ${state.score}.`);
      }
    }
    paint(ctx, state, { shot: 'live', time: state.time });
  }
  requestAnimationFrame(frame);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const { shot } = readShotQuery(window.location.search);
  if (shot && shot !== 'live') {
    shotMode = true;
    paintShot(ctx, window.location.search);
    return;
  }
  announce('MOTHERLODE — dig deep, gold pays times six. SPACE swings the pickaxe.');
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', () => audio.unlock(), { once: true });
boot();
