// Laskar Senja — boot + main loop.
import { newGame, update } from './game.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = newGame();
window.__game = state; // exposed for play-testing via CDP.

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
}
bindInput(canvas, state);

let last = performance.now();
let painted = false;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  update(state, dt);
  render(ctx, state);
  if (!painted) {
    painted = true;
    window.__shotReady = true; // first real frame is on the canvas now.
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
