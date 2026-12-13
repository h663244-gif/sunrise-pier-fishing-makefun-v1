// Sunrise Pier — Golden Catch: keyboard and pointer input. One button does
// almost everything — hold to charge the cast and to reel, release to throw
// and to ease the tension — with B for the shop, R for a new dawn after
// noon, and M to mute. Mouse position aims the cast; shop rows are clicked
// with the same rectangles render.js draws.

import { H, SHOP_ROWS, SHOP_ROW_W, SHOP_ROW_X, W } from './config.js';
import { clamp } from './random.js';
import { pressAction, releaseAction, shopAction, toggleShop } from './world.js';

export function attachInput(canvas, getState, sfx, onRestart) {
  let spaceHeld = false;
  let pointerHeld = false;

  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (W / rect.width),
      y: (ev.clientY - rect.top) * (H / rect.height),
    };
  }

  function aimFromY(y) {
    const state = getState();
    if (state.phase === 'aim' || state.phase === 'power') {
      // Higher pointer, higher arc: map the screen to a launch angle.
      state.angle = clamp(-1.12 + (y / H) * 0.85, -1.12, -0.27);
    }
  }

  window.addEventListener('keydown', (ev) => {
    const state = getState();
    if (ev.code === 'Space') {
      ev.preventDefault();
      sfx.ensure();
      if (!ev.repeat) {
        spaceHeld = true;
        pressAction(state, sfx);
      }
    } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
      ev.preventDefault();
      state.angle = clamp(state.angle - 0.045, -1.12, -0.27);
    } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
      ev.preventDefault();
      state.angle = clamp(state.angle + 0.045, -1.12, -0.27);
    } else if (ev.code === 'KeyB') {
      sfx.ensure();
      toggleShop(state, sfx);
    } else if (ev.code === 'KeyM') {
      const muted = sfx.toggleMute();
      state.message = muted ? 'Sound off — M to bring the gulls back' : 'Sound on';
    } else if (ev.code === 'KeyR') {
      if (state.phase === 'end') onRestart();
    } else if (state.shopOpen && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(ev.code)) {
      const row = SHOP_ROWS[Number(ev.code.slice(-1)) - 1];
      if (row) shopAction(state, row.id, sfx);
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') {
      ev.preventDefault();
      spaceHeld = false;
      releaseAction(getState(), sfx);
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    aimFromY(toGame(ev).y);
  });

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    sfx.ensure();
    const state = getState();
    const p = toGame(ev);
    if (state.shopOpen) {
      for (const row of SHOP_ROWS) {
        if (p.x >= SHOP_ROW_X && p.x <= SHOP_ROW_X + SHOP_ROW_W
          && p.y >= row.y && p.y <= row.y + row.h) {
          shopAction(state, row.id, sfx);
          return;
        }
      }
      return;
    }
    if (state.phase === 'end') {
      onRestart();
      return;
    }
    pointerHeld = true;
    aimFromY(p.y);
    pressAction(state, sfx);
  });

  function pointerUp(ev) {
    if (!pointerHeld) return;
    pointerHeld = false;
    releaseAction(getState(), sfx);
    if (ev) ev.preventDefault();
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', () => {
    spaceHeld = false;
    pointerHeld = false;
  });

  return {
    held: () => spaceHeld || pointerHeld,
  };
}
