// Sunrise Pier — Golden Catch: boot and frame loop. Reads ?seed= and
// ?shot= from the address (the screenshot scenes), wires input, and runs
// update/draw on requestAnimationFrame with a clamped step so a stalled
// tab never makes the fish teleport.

import { Sfx } from './audio.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { createState, restartDay, update } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shot = params.get('shot');

let state = createState(seed);
if (shot) state = applyShot(state, shot);

const sfx = new Sfx();
const input = attachInput(canvas, () => state, sfx, () => {
  state = restartDay(state);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  update(state, dt, input.held(), sfx);
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
