// Sunrise Pier — Golden Catch: all drawing. A warm dawn pier, a bent rod, a
// fish on the line, and a HUD that always answers three questions at a
// glance: how many fish, what the day is worth, and what is in the log.
// The sky, sun and sea all slide from sunrise to noon with state.dayT.

import {
  H, HORIZON, LOG_PANEL, PIER_DECK_Y, PIER_END_X, RARITY_COLORS,
  ROD_HANDLE, ROD_TIP, SHOP_PANEL, SHOP_ROWS, SHOP_ROW_W, SHOP_ROW_X,
  UPGRADES, W, fmtClock, fmtCoins,
} from './config.js';
import { clamp, lerp } from './random.js';
import { clockMinutes, dayValue, tensionZone, unsoldValue, waterSurfaceY } from './world.js';

const FONT = '"Trebuchet MS", Verdana, system-ui, sans-serif';

// ---- small helpers --------------------------------------------------------

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(lerp(v, cb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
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

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,24,36,0.55)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, alpha = 0.84) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(9,31,45,${alpha})`;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,205,140,0.65)';
  ctx.stroke();
}

// Deterministic pseudo-random from an integer, for sparkles and plank grain
// that must not shimmer between frames.
function prand(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function palette(dayT) {
  return {
    skyTop: mix('#2e4478', '#2f7fc4', dayT),
    skyMid: mix('#c65d7b', '#79bce0', dayT),
    horizon: mix('#ffb36b', '#dcf3f0', dayT),
    sun: mix('#ffd97a', '#fff3b0', dayT),
    sunX: lerp(660, 880, dayT),
    sunY: lerp(300, 108, dayT),
    seaTop: mix('#2b7186', '#2fa3b8', dayT),
    seaBot: mix('#10394f', '#155e7c', dayT),
    cloud: mix('#f7c8b8', '#ffffff', dayT),
    hill: mix('#4a3f63', '#5d84a0', dayT),
  };
}

// ---- scene ----------------------------------------------------------------

const CLOUDS = [
  { x: 120, y: 74, s: 1.15 }, { x: 360, y: 46, s: 0.8 }, { x: 560, y: 104, s: 0.65 },
  { x: 800, y: 58, s: 1.0 }, { x: 1030, y: 120, s: 0.7 }, { x: 1180, y: 52, s: 0.9 },
  { x: 240, y: 150, s: 0.55 }, { x: 920, y: 168, s: 0.5 },
];

function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  // Sun with a soft halo.
  const glow = ctx.createRadialGradient(pal.sunX, pal.sunY, 8, pal.sunX, pal.sunY, 210);
  glow.addColorStop(0, 'rgba(255,220,140,0.85)');
  glow.addColorStop(0.35, 'rgba(255,190,110,0.35)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(pal.sunX - 220, pal.sunY - 220, 440, 440);
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 44, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#fff8dc';
  ctx.fill();

  // Clouds: overlapping puffs with a warm underside.
  for (const c of CLOUDS) {
    const cx = ((c.x + state.t * 4) % (W + 260)) - 130;
    ctx.fillStyle = pal.cloud;
    ctx.globalAlpha = 0.92;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24], [-14, -10, 20]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * c.s, c.y + dy * c.s, r * c.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Gulls wheeling over the water.
  ctx.strokeStyle = 'rgba(30,45,70,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const gx = 180 + i * 150 + Math.sin(state.t * 0.4 + i * 2.1) * 26;
    const gy = 96 + (i % 3) * 44 + Math.cos(state.t * 0.6 + i) * 8;
    const flap = Math.sin(state.t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }

  // Distant headland, left; lighthouse on its rock, right.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  ctx.quadraticCurveTo(90, HORIZON - 64, 210, HORIZON - 34);
  ctx.quadraticCurveTo(300, HORIZON - 14, 380, HORIZON);
  ctx.closePath();
  ctx.fill();

  const lx = 962;
  ctx.fillStyle = '#5a4a52';
  ctx.beginPath();
  ctx.moveTo(lx - 34, HORIZON + 6);
  ctx.lineTo(lx - 12, HORIZON - 22);
  ctx.lineTo(lx + 16, HORIZON - 22);
  ctx.lineTo(lx + 36, HORIZON + 6);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f42';
    const wTop = 15 - i * 1.6;
    const y0 = HORIZON - 22 - i * 24;
    ctx.beginPath();
    ctx.moveTo(lx - wTop - 2, y0);
    ctx.lineTo(lx + wTop + 2, y0);
    ctx.lineTo(lx + wTop, y0 - 24);
    ctx.lineTo(lx - wTop, y0 - 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2c3542';
  ctx.fillRect(lx - 11, HORIZON - 132, 22, 14);
  ctx.beginPath();
  ctx.moveTo(lx - 14, HORIZON - 132);
  ctx.lineTo(lx, HORIZON - 148);
  ctx.lineTo(lx + 14, HORIZON - 132);
  ctx.closePath();
  ctx.fill();
  const lampGlow = ctx.createRadialGradient(lx, HORIZON - 125, 2, lx, HORIZON - 125, 34);
  lampGlow.addColorStop(0, `rgba(255,240,170,${0.95 - state.dayT * 0.7})`);
  lampGlow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(lx - 36, HORIZON - 161, 72, 72);

  // A little sailboat crossing the light.
  const bx = 712 + Math.sin(state.t * 0.05) * 30;
  const by = HORIZON + 14;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(bx, by - 46);
  ctx.lineTo(bx, by - 4);
  ctx.lineTo(bx + 30, by - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f3d9b8';
  ctx.beginPath();
  ctx.moveTo(bx - 3, by - 38);
  ctx.lineTo(bx - 3, by - 4);
  ctx.lineTo(bx - 22, by - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4a32';
  ctx.beginPath();
  ctx.moveTo(bx - 26, by - 2);
  ctx.lineTo(bx + 34, by - 2);
  ctx.lineTo(bx + 24, by + 8);
  ctx.lineTo(bx - 16, by + 8);
  ctx.closePath();
  ctx.fill();
}

function drawSea(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, pal.seaTop);
  g.addColorStop(1, pal.seaBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // The sun's glitter path.
  for (let i = 0; i < 110; i++) {
    const y = HORIZON + 8 + prand(i) * (H - HORIZON - 30);
    const spread = 26 + (y - HORIZON) * 0.62;
    const x = pal.sunX + (prand(i + 500) - 0.5) * spread * 2
      + Math.sin(state.t * 1.6 + i) * 5;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.t * 2.4 + i * 1.31));
    ctx.strokeStyle = `rgba(255,214,130,${0.75 * tw})`;
    ctx.lineWidth = 2.6;
    const len = 10 + prand(i + 900) * 30 * ((y - HORIZON) / (H - HORIZON) + 0.3);
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }

  // Rolling wave strokes.
  ctx.lineWidth = 2;
  for (let row = 0; row < 13; row++) {
    const y = HORIZON + 26 + row * 30;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + row * 0.008})`;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 173 + row * 67 + state.t * (10 + row * 2)) % (W + 160)) - 80;
      ctx.beginPath();
      ctx.arc(x, y, 26 + row * 2, Math.PI * 1.12, Math.PI * 1.55);
      ctx.stroke();
    }
  }
}

// A fish, drawn facing +x with its nose at +len/2. `flip` mirrors it so the
// head points back toward the pier. Patterns come from the species table.
export function drawFish(ctx, x, y, len, angle, sp, { flip = false, wiggle = 0, alpha = 1, shadow = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(wiggle) * 0.05);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const hgt = len * 0.30;
  const body = shadow ? '#0d2c3d' : sp.body;
  const belly = shadow ? '#0d2c3d' : sp.belly;
  const fin = shadow ? '#0d2c3d' : sp.fin;
  const mark = shadow ? '#0d2c3d' : sp.mark;

  // Tail fin, swaying with the wiggle.
  const sway = Math.sin(wiggle) * len * 0.05;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.30, 0);
  ctx.quadraticCurveTo(-len * 0.46, -hgt * 0.55 + sway, -len * 0.52, -hgt * 0.78 + sway);
  ctx.quadraticCurveTo(-len * 0.42, sway * 0.4, -len * 0.52, hgt * 0.78 + sway);
  ctx.quadraticCurveTo(-len * 0.46, hgt * 0.55 + sway, -len * 0.30, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.86, len * 0.16, -hgt * 0.40);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.30, -len * 0.12, -hgt * 0.42);
  ctx.fill();

  // Body.
  const bg = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bg.addColorStop(0, body);
  bg.addColorStop(0.62, body);
  bg.addColorStop(1, belly);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.52, -len * 0.05, -hgt * 0.48);
  ctx.quadraticCurveTo(-len * 0.30, -hgt * 0.42, -len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.30, hgt * 0.42, -len * 0.05, hgt * 0.48);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.52, len * 0.5, 0);
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, len * 0.012);
  ctx.strokeStyle = 'rgba(10,30,45,0.35)';
  ctx.stroke();

  if (!shadow) {
    ctx.save();
    ctx.clip();
    if (sp.pattern === 'stripes') {
      ctx.strokeStyle = mark;
      ctx.lineWidth = len * 0.045;
      ctx.globalAlpha = alpha * 0.75;
      for (let i = 0; i < 5; i++) {
        const sx = len * (0.22 - i * 0.13);
        ctx.beginPath();
        ctx.moveTo(sx, -hgt * 0.55);
        ctx.quadraticCurveTo(sx - len * 0.05, 0, sx, hgt * 0.55);
        ctx.stroke();
      }
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = mark;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = alpha * 0.4;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          const sx = len * (0.18 - i * 0.09) + (row % 2) * len * 0.04;
          const sy = -hgt * 0.26 + row * hgt * 0.26;
          ctx.beginPath();
          ctx.arc(sx, sy, len * 0.055, Math.PI * 0.15, Math.PI * 0.95);
          ctx.stroke();
        }
      }
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = mark;
      ctx.globalAlpha = alpha * 0.8;
      const spots = [[0.24, -0.18, 0.075], [0.05, 0.12, 0.09], [-0.12, -0.2, 0.07],
        [-0.24, 0.08, 0.06], [0.14, 0.26, 0.055], [-0.02, -0.3, 0.05]];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx * len, sy * hgt * 1.6, sr * len, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = mark;
      ctx.lineWidth = 2;
      ctx.globalAlpha = alpha * 0.5;
      ctx.beginPath();
      ctx.moveTo(len * 0.34, -hgt * 0.05);
      ctx.quadraticCurveTo(0, hgt * 0.08, -len * 0.3, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
  }

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.16);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.52, -len * 0.08, hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.04, hgt * 0.2, len * 0.16, hgt * 0.16);
  ctx.fill();

  if (sp.bill && !shadow) {
    ctx.fillStyle = mark;
    ctx.beginPath();
    ctx.moveTo(len * 0.46, -hgt * 0.07);
    ctx.lineTo(len * 0.86, 0);
    ctx.lineTo(len * 0.46, hgt * 0.07);
    ctx.closePath();
    ctx.fill();
  }

  if (!shadow) {
    // Gill curve, eye, mouth.
    ctx.strokeStyle = 'rgba(10,30,45,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, hgt * 0.34, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.36, -hgt * 0.14, Math.max(3, len * 0.038), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12242f';
    ctx.beginPath();
    ctx.arc(len * 0.375, -hgt * 0.14, Math.max(1.8, len * 0.021), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,30,45,0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(len * 0.455, hgt * 0.06, len * 0.045, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPier(ctx, state) {
  // Posts going down into the water, with foam collars.
  for (const px of [46, 168, 292, 414]) {
    ctx.fillStyle = '#5d4230';
    ctx.fillRect(px, PIER_DECK_Y + 8, 20, 178);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(px + 13, PIER_DECK_Y + 8, 7, 178);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + 10, PIER_DECK_Y + 128, 30 + Math.sin(state.t * 2 + px) * 4, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Cross braces.
  ctx.strokeStyle = '#4e3727';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(56, PIER_DECK_Y + 120);
  ctx.lineTo(178, PIER_DECK_Y + 40);
  ctx.moveTo(302, PIER_DECK_Y + 120);
  ctx.lineTo(424, PIER_DECK_Y + 40);
  ctx.stroke();

  // Deck planks.
  for (let x = -6; x < PIER_END_X; x += 46) {
    const tone = 0.92 + prand(x) * 0.16;
    ctx.fillStyle = `rgb(${Math.round(150 * tone)},${Math.round(108 * tone)},${Math.round(72 * tone)})`;
    ctx.fillRect(x, PIER_DECK_Y, 43, 24);
    ctx.strokeStyle = 'rgba(70,45,28,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 6, PIER_DECK_Y + 7 + prand(x + 3) * 9);
    ctx.lineTo(x + 38, PIER_DECK_Y + 7 + prand(x + 5) * 9);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4c33';
  ctx.fillRect(-6, PIER_DECK_Y + 24, PIER_END_X + 6, 12);
  ctx.fillStyle = 'rgba(255,220,170,0.5)';
  ctx.fillRect(-6, PIER_DECK_Y, PIER_END_X + 6, 3);

  // Hanging sign under the deck.
  ctx.fillStyle = '#7c5a3c';
  rr(ctx, 96, PIER_DECK_Y + 48, 196, 40, 6);
  ctx.fill();
  ctx.strokeStyle = '#54391f';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SUNRISE PIER', 194, PIER_DECK_Y + 69, 21, '#ffe9c4', 'center', 800);

  // Crates with a stencilled fish.
  for (const [cx, cy, s] of [[34, PIER_DECK_Y - 52, 52], [92, PIER_DECK_Y - 52, 52], [63, PIER_DECK_Y - 100, 48]]) {
    ctx.fillStyle = '#a87c50';
    ctx.fillRect(cx, cy, s, s);
    ctx.strokeStyle = '#6e4c33';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 2, cy + 2, s - 4, s - 4);
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 2);
    ctx.lineTo(cx + s - 2, cy + s - 2);
    ctx.moveTo(cx + s - 2, cy + 2);
    ctx.lineTo(cx + 2, cy + s - 2);
    ctx.stroke();
  }

  // The catch bucket, tails flapping.
  const bx = 196;
  const by = PIER_DECK_Y;
  ctx.fillStyle = '#8fa5ad';
  ctx.beginPath();
  ctx.moveTo(bx - 34, by - 46);
  ctx.lineTo(bx + 34, by - 46);
  ctx.lineTo(bx + 27, by);
  ctx.lineTo(bx - 27, by);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8ccd2';
  ctx.beginPath();
  ctx.ellipse(bx, by - 46, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d92';
  ctx.beginPath();
  ctx.ellipse(bx, by - 46, 29, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.catchCount > 0) {
    const tailSp = state.log[state.log.length - 1].species;
    drawFish(ctx, bx - 8, by - 58, 62, -1.15 + Math.sin(state.t * 7) * 0.12, tailSp, { wiggle: state.t * 7 });
    if (state.catchCount > 2) {
      drawFish(ctx, bx + 16, by - 54, 52, -1.9 + Math.cos(state.t * 8) * 0.12, tailSp, { wiggle: state.t * 8 });
    }
  }
  ctx.strokeStyle = '#5d727b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx, by - 46, 32, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Coiled rope and a spare bobber.
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(272, PIER_DECK_Y - 5 - i * 5, 26 - i * 5, 7 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lantern post at the pier end, still glowing at dawn.
  ctx.fillStyle = '#4e3727';
  ctx.fillRect(432, PIER_DECK_Y - 118, 9, 118);
  ctx.fillRect(432, PIER_DECK_Y - 118, 34, 8);
  const glowA = 0.75 - state.dayT * 0.65;
  const lg = ctx.createRadialGradient(458, PIER_DECK_Y - 92, 3, 458, PIER_DECK_Y - 92, 56);
  lg.addColorStop(0, `rgba(255,214,130,${glowA})`);
  lg.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(400, PIER_DECK_Y - 150, 116, 116);
  ctx.fillStyle = '#2c3542';
  rr(ctx, 446, PIER_DECK_Y - 110, 24, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  rr(ctx, 450, PIER_DECK_Y - 105, 16, 24, 4);
  ctx.fill();

  // A gull supervising from the last post.
  const gx = 414;
  const gy = PIER_DECK_Y - 16;
  ctx.fillStyle = '#f4f6f7';
  ctx.beginPath();
  ctx.ellipse(gx, gy, 17, 10, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx + 14, gy - 9, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(gx + 20, gy - 10);
  ctx.lineTo(gx + 31, gy - 7);
  ctx.lineTo(gx + 20, gy - 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#12242f';
  ctx.beginPath();
  ctx.arc(gx + 15, gy - 11, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c7d2d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gx - 14, gy - 3);
  ctx.quadraticCurveTo(gx, gy - 9, gx + 10, gy - 4);
  ctx.stroke();
}

function rodTipPos(state) {
  const bend = state.phase === 'reel' && state.hooked
    ? state.hooked.tension / 100
    : state.phase === 'power' ? state.power / 220 : 0.12;
  return {
    x: ROD_TIP.x - bend * 26,
    y: ROD_TIP.y + bend * 58,
    bend,
  };
}

function drawAngler(ctx, state) {
  const lean = state.phase === 'reel' && state.hooked ? state.hooked.tension / 100 * 0.14 : 0.03;
  const hipX = 334;
  const hipY = PIER_DECK_Y - 62;
  const shoulderX = hipX + 16 + lean * 60;
  const shoulderY = hipY - 58;

  // Legs and boots, braced against the pull.
  ctx.strokeStyle = '#33505e';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX - 4, hipY);
  ctx.lineTo(hipX - 22, PIER_DECK_Y - 8);
  ctx.moveTo(hipX + 8, hipY);
  ctx.lineTo(hipX + 30, PIER_DECK_Y - 8);
  ctx.stroke();
  ctx.fillStyle = '#5d4230';
  rr(ctx, hipX - 40, PIER_DECK_Y - 14, 30, 13, 5);
  ctx.fill();
  rr(ctx, hipX + 18, PIER_DECK_Y - 14, 32, 13, 5);
  ctx.fill();

  // Mustard jacket torso.
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(hipX - 20, hipY + 8);
  ctx.quadraticCurveTo(hipX - 26, shoulderY + 6, shoulderX - 12, shoulderY - 8);
  ctx.quadraticCurveTo(shoulderX + 16, shoulderY - 12, shoulderX + 18, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 14, hipY - 6, hipX + 20, hipY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9822a';
  ctx.fillRect(hipX - 20, hipY - 2, 42, 10);

  // Head, beard, wide-brim hat, red scarf.
  const headX = shoulderX + 4;
  const headY = shoulderY - 30;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(headX, headY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e5138';
  ctx.beginPath();
  ctx.arc(headX + 3, headY + 9, 13, Math.PI * 0.05, Math.PI * 0.95);
  ctx.fill();
  ctx.fillStyle = '#12242f';
  ctx.beginPath();
  ctx.arc(headX + 9, headY - 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX + 8, headY + 5, 6, Math.PI * 0.15, Math.PI * 0.7);
  ctx.stroke();
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 13, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 14, 17, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f42';
  rr(ctx, shoulderX - 8, shoulderY - 14, 30, 11, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY - 4);
  ctx.lineTo(shoulderX - 20, shoulderY + 26 + Math.sin(state.t * 3) * 3);
  ctx.lineTo(shoulderX + 2, shoulderY + 22);
  ctx.closePath();
  ctx.fill();

  // Arms reaching to the rod handle.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 30, ROD_HANDLE.x - 6, ROD_HANDLE.y + 8);
  ctx.stroke();
  ctx.strokeStyle = '#d18f2f';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 16);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 44, ROD_HANDLE.x - 22, ROD_HANDLE.y + 22);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(ROD_HANDLE.x - 4, ROD_HANDLE.y + 6, 8, 0, Math.PI * 2);
  ctx.arc(ROD_HANDLE.x - 22, ROD_HANDLE.y + 22, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // The rod itself, bending under load, with guides and a reel.
  const tip = rodTipPos(state);
  const midX = lerp(ROD_HANDLE.x, tip.x, 0.55);
  const midY = lerp(ROD_HANDLE.y, tip.y, 0.55) - 26 + tip.bend * 34;
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ROD_HANDLE.x - 30, ROD_HANDLE.y + 26);
  ctx.lineTo(ROD_HANDLE.x, ROD_HANDLE.y);
  ctx.stroke();
  ctx.strokeStyle = '#7c4a2d';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(ROD_HANDLE.x, ROD_HANDLE.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#d9c9a8';
  for (const k of [0.35, 0.6, 0.82, 1]) {
    const gx = (1 - k) * (1 - k) * ROD_HANDLE.x + 2 * (1 - k) * k * midX + k * k * tip.x;
    const gy = (1 - k) * (1 - k) * ROD_HANDLE.y + 2 * (1 - k) * k * midY + k * k * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2c3542';
  ctx.beginPath();
  ctx.arc(ROD_HANDLE.x - 2, ROD_HANDLE.y + 20, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(ROD_HANDLE.x - 2, ROD_HANDLE.y + 20, 5, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawLine(ctx, from, to, sag) {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + sag;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,30,45,0.45)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.strokeStyle = '#fff6dd';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#f4f6f7';
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.arc(x, y, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,45,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#2c3542';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y - 19);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y - 21, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawWaterAction(ctx, state, tip) {
  // Fish shadows circling the bobber while waiting.
  if (state.phase === 'wait' || state.phase === 'bite') {
    for (const s of state.shadows) {
      drawFish(ctx, s.x, s.y, s.len, Math.sin(state.t * 2 + s.phase) * 0.08,
        { body: '#0d2c3d', belly: '#0d2c3d', fin: '#0d2c3d', mark: '#0d2c3d', pattern: 'plain' },
        { flip: s.dir < 0, wiggle: state.t * 6 + s.phase, alpha: 0.4, shadow: true });
    }
  }

  // Ripples under everything.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * r.life})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const h = state.hooked;
  if (h && state.phase !== 'caught') {
    // The star of every screenshot: a fish on the line, splashing.
    const angle = h.angle ?? -0.42;
    const mouth = {
      x: h.x - Math.cos(angle) * h.species.len * 0.5,
      y: h.y - Math.sin(angle) * h.species.len * 0.5,
    };
    const surfY = waterSurfaceY(h.x);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.6;
    for (const [rx, rr2] of [[0, 54], [-34, 34], [38, 40]]) {
      ctx.beginPath();
      ctx.ellipse(h.x + rx, surfY + 8, rr2 + Math.sin(state.t * 5 + rx) * 5, (rr2) * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawLine(ctx, tip, mouth, 6);
    // Hook glinting at the mouth.
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mouth.x + 4, mouth.y + 5, 7, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
    drawFish(ctx, h.x, h.y, h.species.len, angle, h.species,
      { flip: true, wiggle: h.wiggle ?? state.t * 9 });
    if (h.species.id === 'koi') {
      ctx.fillStyle = 'rgba(255,217,77,0.9)';
      for (let i = 0; i < 10; i++) {
        const sx = h.x + Math.sin(i * 2.4 + state.t * 3) * h.species.len * 0.55;
        const sy = h.y + Math.cos(i * 1.9 + state.t * 4) * 42;
        const r = 2.6 + Math.sin(state.t * 6 + i) * 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 2);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx, sy + r * 2);
        ctx.lineTo(sx - r, sy);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Name tag so the catch reads instantly.
    const label = `${h.species.name} · ${h.kg.toFixed(1)} kg`;
    ctx.font = `800 19px ${FONT}`;
    const tw = ctx.measureText(label).width + 26;
    const lx = clamp(h.x - tw / 2, 470, LOG_PANEL.x - tw - 8);
    const ly = h.y - h.species.len * 0.42 - 34;
    rr(ctx, lx, ly, tw, 32, 16);
    ctx.fillStyle = 'rgba(9,31,45,0.82)';
    ctx.fill();
    ctx.strokeStyle = RARITY_COLORS[h.species.rarity];
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, lx + tw / 2, ly + 17, 19, RARITY_COLORS[h.species.rarity], 'center', 800);
  } else if (state.bobber) {
    const b = state.bobber;
    drawLine(ctx, tip, { x: b.x, y: b.y - 14 }, state.phase === 'cast' ? 4 : 26);
    drawBobber(ctx, b.x, b.y);
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(state.t * 18) * 0.12;
      ctx.save();
      ctx.translate(b.x, b.y - 64);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#d64541';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffe9c4';
      ctx.stroke();
      text(ctx, '!', 0, 2, 34, '#ffffff', 'center', 900);
      ctx.restore();
    }
  } else if (state.phase === 'aim' || state.phase === 'power') {
    // Dotted preview of the cast arc.
    const speed = 210 + (state.phase === 'power' ? state.power : 62) * 2.8;
    let px = tip.x;
    let py = tip.y;
    let vx = Math.cos(state.angle) * speed;
    let vy = Math.sin(state.angle) * speed;
    ctx.fillStyle = 'rgba(255,246,221,0.75)';
    for (let i = 0; i < 26; i++) {
      const dt = 0.09;
      vy += 900 * dt;
      px += vx * dt;
      py += vy * dt;
      if (py > waterSurfaceY(px)) break;
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawLine(ctx, tip, { x: tip.x + 26, y: tip.y + 74 }, 4);
    drawBobber(ctx, tip.x + 28, tip.y + 86);
  }

  if (h && state.phase === 'caught') {
    drawFish(ctx, h.x, h.y, h.species.len, h.angle ?? 0, h.species,
      { flip: true, wiggle: state.t * 12 });
  }

  // Splash droplets on top.
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of state.splash) {
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ------------------------------------------------------------------

function chip(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(9,31,45,0.82)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,205,140,0.6)';
  ctx.stroke();
}

function coinIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f6c945';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#b9821e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(185,130,30,0.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(ctx, 'C', x, y + 1, r * 1.05, '#8a5f10', 'center', 900);
}

function drawHud(ctx, state) {
  // Title + day clock, top left.
  chip(ctx, 16, 14, 408, 62);
  text(ctx, 'SUNRISE PIER', 34, 36, 24, '#ffe9c4', 'left', 900);
  text(ctx, 'Golden Catch', 34, 60, 16, '#ffd97a', 'left', 700);
  // Sun progress from sunrise to noon: a small arc inside the chip.
  const arcCx = 314;
  const arcCy = 68;
  const arcR = 42;
  ctx.strokeStyle = 'rgba(255,233,196,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcCx, arcCy, arcR, Math.PI, Math.PI * 2);
  ctx.stroke();
  const sunA = Math.PI + state.dayT * Math.PI;
  const sx = arcCx + Math.cos(sunA) * arcR;
  const sy = arcCy + Math.sin(sunA) * arcR;
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d';
  ctx.fill();
  text(ctx, fmtClock(clockMinutes(state)), arcCx, 52, 20, '#ffffff', 'center', 900);
  text(ctx, '06:00', arcCx - arcR - 4, 68, 11.5, '#cfe3ea', 'right', 700);
  text(ctx, '12:00', arcCx + arcR + 4, 68, 11.5, '#cfe3ea', 'left', 700);

  // The three numbers that matter, top right: catch, coins, day value.
  const chips = [
    { x: 742, w: 168, label: 'CATCH', value: `× ${state.catchCount}`, color: '#9fe3a8' },
    { x: 920, w: 158, label: 'COINS', value: fmtCoins(state.coins), color: '#ffd94d' },
    { x: 1088, w: 176, label: 'DAY VALUE', value: fmtCoins(dayValue(state)), color: '#ffb3a0' },
  ];
  for (const c of chips) {
    chip(ctx, c.x, 14, c.w, 62);
    text(ctx, c.label, c.x + c.w / 2, 32, 14, '#cfe3ea', 'center', 800);
    text(ctx, c.value, c.x + c.w / 2, 58, 27, c.color, 'center', 900);
  }
  drawFish(ctx, 772, 56, 44, 0, { body: '#9fe3a8', belly: '#e6f7e8', fin: '#5da86a', mark: '#3c7a48', pattern: 'plain' });
  coinIcon(ctx, 950, 56, 13);

  if (!state.shopOpen) drawLog(ctx, state);

  // Prompt pill along the bottom.
  const msg = state.message;
  ctx.font = `700 19px ${FONT}`;
  const mw = Math.min(880, ctx.measureText(msg).width + 48);
  const mx = (W - mw) / 2;
  rr(ctx, mx, H - 58, mw, 44, 22);
  ctx.fillStyle = 'rgba(9,31,45,0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,205,140,0.55)';
  ctx.stroke();
  text(ctx, msg, W / 2, H - 35, 19, '#fff3d9', 'center', 700);
  text(ctx, 'SPACE hold/release · B shop · M mute', W - 18, H - 20, 13, 'rgba(255,243,217,0.75)', 'right', 600);

  if (state.phase === 'power') drawPowerMeter(ctx, state);
  if (state.phase === 'reel' && state.hooked) drawTensionMeter(ctx, state);

  if (state.banner && state.phase !== 'end') {
    const b = state.banner;
    ctx.font = `900 34px ${FONT}`;
    const titleW = ctx.measureText(b.title).width;
    ctx.font = `700 17px ${FONT}`;
    const subW = ctx.measureText(b.sub).width;
    const bw = Math.max(titleW, subW, 320) + 64;
    const bx = (W - bw) / 2;
    rr(ctx, bx, 96, bw, 78, 18);
    ctx.fillStyle = 'rgba(9,31,45,0.78)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd94d';
    ctx.stroke();
    text(ctx, b.title, W / 2, 126, 34, '#ffd94d', 'center', 900);
    text(ctx, b.sub, W / 2, 156, 17, '#fff3d9', 'center', 700);
  }
}

function drawLog(ctx, state) {
  const { x, y, w, h } = LOG_PANEL;
  panel(ctx, x, y, w, h);
  text(ctx, 'CATCH LOG', x + 18, y + 28, 21, '#ffe9c4', 'left', 900);
  text(ctx, `${state.catchCount} fish`, x + w - 18, y + 28, 16, '#9fe3a8', 'right', 800);
  ctx.strokeStyle = 'rgba(255,205,140,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 48);
  ctx.lineTo(x + w - 16, y + 48);
  ctx.stroke();

  const rows = state.log.slice(-7);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet —', x + w / 2, y + 110, 17, '#cfe3ea', 'center', 600);
    text(ctx, 'the dawn bite is coming', x + w / 2, y + 136, 17, '#cfe3ea', 'center', 600);
  }
  rows.forEach((e, i) => {
    const ry = y + 74 + i * 33;
    ctx.globalAlpha = e.sold ? 0.45 : 1;
    ctx.beginPath();
    ctx.arc(x + 26, ry, 7, 0, Math.PI * 2);
    ctx.fillStyle = e.species.body;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.stroke();
    text(ctx, e.species.name, x + 42, ry, 15, RARITY_COLORS[e.species.rarity], 'left', 800);
    text(ctx, `${e.kg.toFixed(1)}kg`, x + w - 74, ry, 14, '#cfe3ea', 'right', 600);
    text(ctx, e.sold ? 'sold' : `${e.value}c`, x + w - 16, ry, 16, '#ffd94d', 'right', 800);
    ctx.globalAlpha = 1;
  });

  const fy = y + h - 58;
  ctx.strokeStyle = 'rgba(255,205,140,0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 16, fy - 14);
  ctx.lineTo(x + w - 16, fy - 14);
  ctx.stroke();
  text(ctx, 'Unsold catch', x + 18, fy + 8, 16, '#cfe3ea', 'left', 700);
  text(ctx, `${fmtCoins(unsoldValue(state))} coins`, x + w - 18, fy + 8, 18, '#ffd94d', 'right', 900);
  text(ctx, 'Day total', x + 18, fy + 34, 16, '#cfe3ea', 'left', 700);
  text(ctx, `${fmtCoins(dayValue(state))} coins`, x + w - 18, fy + 34, 18, '#ffb3a0', 'right', 900);
}

function drawPowerMeter(ctx, state) {
  const x = 340;
  const y = H - 132;
  const w = 600;
  text(ctx, 'CAST POWER', x, y - 16, 16, '#ffe9c4', 'left', 900);
  text(ctx, 'far water = rarer fish', x + w, y - 16, 15, '#cfe3ea', 'right', 600);
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(9,31,45,0.8)';
  ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7fd08a');
  g.addColorStop(0.6, '#ffd94d');
  g.addColorStop(1, '#e2604d');
  rr(ctx, x + 3, y + 3, (w - 6) * state.power / 100, 20, 10);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, 26, 13);
  ctx.stroke();
}

function drawTensionMeter(ctx, state) {
  const h = state.hooked;
  const zone = tensionZone(state);
  const x = 340;
  const y = H - 132;
  const w = 600;
  text(ctx, `LINE TENSION — ${h.species.name}`, x, y - 16, 16, '#ffe9c4', 'left', 900);
  text(ctx, `${Math.max(0, Math.round(h.dist))}% line out`, x + w, y - 16, 15, '#cfe3ea', 'right', 700);
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(9,31,45,0.85)';
  ctx.fill();
  const seg = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + 3 + (w - 6) * from / 100, y + 3, (w - 6) * (to - from) / 100, 20);
  };
  seg(0, zone.lo, '#e8a33d');
  seg(zone.lo, zone.hi, '#58c472');
  seg(zone.hi, 100, '#d64541');
  ctx.save();
  rr(ctx, x, y, w, 26, 13);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, 9);
  ctx.restore();
  const nx = x + 3 + (w - 6) * h.tension / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 6);
  ctx.lineTo(nx - 8, y - 18);
  ctx.lineTo(nx + 8, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 34);
  text(ctx, 'SLACK', x + (w * zone.lo) / 200, y + 42, 13, '#e8a33d', 'center', 800);
  text(ctx, 'PERFECT', x + w * (zone.lo + zone.hi) / 200, y + 42, 13, '#58c472', 'center', 800);
  text(ctx, 'SNAP!', x + w * (zone.hi + 100) / 200, y + 42, 13, '#ff8a80', 'center', 800);
}

// ---- shop & end panels ------------------------------------------------------

function drawShopIcon(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sell') {
    coinIcon(ctx, -12, 4, 15);
    coinIcon(ctx, 14, -6, 12);
    coinIcon(ctx, 16, 12, 10);
  } else if (kind === 'rod') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 20);
    ctx.quadraticCurveTo(4, -16, 26, -24);
    ctx.stroke();
    ctx.strokeStyle = '#fff6dd';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.quadraticCurveTo(30, -2, 24, 14);
    ctx.stroke();
    drawFish(ctx, 18, 20, 34, 0.4, { body: '#f6b73c', belly: '#fff3cf', fin: '#e07f2e', mark: '#c75b16', pattern: 'spots' });
  } else if (kind === 'bait') {
    ctx.fillStyle = '#8fa5ad';
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.lineTo(20, -8);
    ctx.lineTo(15, 22);
    ctx.lineTo(-15, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6b73c';
    ctx.beginPath();
    ctx.ellipse(0, -8, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-13 + prand(i) * 26, -13 - prand(i + 9) * 5, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd94d';
      ctx.fill();
    }
  } else if (kind === 'lure') {
    drawFish(ctx, -4, 0, 46, -0.25, { body: '#e2604d', belly: '#fbe3d3', fin: '#b23a2e', mark: '#8f2a20', pattern: 'stripes' });
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(6, 16, 7, Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,77,0.9)';
    ctx.lineWidth = 2.2;
    for (const r of [16, 24]) {
      ctx.beginPath();
      ctx.arc(24, -18, r, -Math.PI * 0.35, Math.PI * 0.25);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawShop(ctx, state) {
  const { x, y, w, h } = SHOP_PANEL;
  panel(ctx, x, y, w, h, 0.985);
  text(ctx, 'HARBOUR SHOP', x + 26, y + 40, 30, '#ffe9c4', 'left', 900);
  text(ctx, 'Sell the catch · upgrade your gear', x + 26, y + 70, 16, '#cfe3ea', 'left', 600);
  coinIcon(ctx, x + w - 128, y + 40, 15);
  text(ctx, fmtCoins(state.coins), x + w - 104, y + 41, 27, '#ffd94d', 'left', 900);

  for (const row of SHOP_ROWS) {
    const rx = SHOP_ROW_X;
    const ry = row.y;
    rr(ctx, rx, ry, SHOP_ROW_W, row.h, 14);
    ctx.fillStyle = 'rgba(255,243,217,0.08)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255,205,140,0.4)';
    ctx.stroke();
    drawShopIcon(ctx, row.id, rx + 44, ry + row.h / 2);

    if (row.id === 'sell') {
      const unsold = state.log.filter((e) => !e.sold);
      text(ctx, 'Sell the catch', rx + 92, ry + 26, 21, '#ffffff', 'left', 900);
      text(ctx, unsold.length
        ? `${unsold.length} fish in the bucket, fresh today`
        : 'The bucket is empty — go catch one',
      rx + 92, ry + 52, 15, '#cfe3ea', 'left', 600);
      const value = unsoldValue(state);
      rr(ctx, rx + SHOP_ROW_W - 176, ry + 14, 158, 46, 12);
      ctx.fillStyle = value > 0 ? '#58c472' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      text(ctx, value > 0 ? `SELL +${fmtCoins(value)}` : 'NOTHING TO SELL',
        rx + SHOP_ROW_W - 97, ry + 38, 18, value > 0 ? '#0d2c1a' : '#9fb6c2', 'center', 900);
    } else {
      const track = UPGRADES.find((u) => u.id === row.id);
      const level = state.upgrades[row.id];
      text(ctx, track.name, rx + 92, ry + 24, 21, '#ffffff', 'left', 900);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(rx + 96 + i * 22, ry + 52, 7, 0, Math.PI * 2);
        ctx.fillStyle = i < level ? '#ffd94d' : 'rgba(255,255,255,0.18)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(255,205,140,0.6)';
        ctx.stroke();
      }
      text(ctx, track.blurb, rx + 172, ry + 52, 14.5, '#cfe3ea', 'left', 600);
      const maxed = level >= track.costs.length;
      const cost = maxed ? null : track.costs[level];
      const afford = !maxed && state.coins >= cost;
      rr(ctx, rx + SHOP_ROW_W - 176, ry + 14, 158, 46, 12);
      ctx.fillStyle = maxed ? 'rgba(255,217,77,0.25)' : afford ? '#f6c945' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      text(ctx, maxed ? 'MAX LEVEL' : `UPGRADE ${cost}c`,
        rx + SHOP_ROW_W - 97, ry + 38, 18,
        maxed ? '#ffd94d' : afford ? '#4a3205' : '#9fb6c2', 'center', 900);
    }
  }
  text(ctx, 'Keys 1–4 or click · B to close and keep fishing',
    x + w / 2, y + h - 26, 15, '#cfe3ea', 'center', 600);
}

function drawEnd(ctx, state) {
  const x = 56;
  const y = 100;
  const w = 486;
  const h = 512;
  panel(ctx, x, y, w, h, 0.98);
  text(ctx, 'NOON — DAY COMPLETE', x + w / 2, y + 44, 29, '#ffe9c4', 'center', 900);
  text(ctx, 'The pier keeper tallies your morning', x + w / 2, y + 76, 16, '#cfe3ea', 'center', 600);

  const value = dayValue(state);
  const grade = value >= 900 ? 'S' : value >= 550 ? 'A' : value >= 320 ? 'B' : value >= 150 ? 'C' : 'D';
  ctx.beginPath();
  ctx.arc(x + 86, y + 150, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,217,77,0.16)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd94d';
  ctx.stroke();
  text(ctx, grade, x + 86, y + 152, 54, '#ffd94d', 'center', 900);
  text(ctx, 'DAY GRADE', x + 86, y + 214, 13, '#cfe3ea', 'center', 800);

  const lines = [
    ['Fish caught', `${state.catchCount}`],
    ['Coins in pocket', fmtCoins(state.coins)],
    ['Unsold catch value', `${fmtCoins(unsoldValue(state))}c`],
    ['Day total worth', `${fmtCoins(value)} coins`],
    ['Lines snapped', `${state.stats.snapped}`],
    ['Fish that escaped', `${state.stats.escaped}`],
  ];
  lines.forEach(([label, val], i) => {
    const ly = y + 122 + i * 36;
    text(ctx, label, x + 160, ly, 17, '#cfe3ea', 'left', 600);
    text(ctx, val, x + w - 30, ly, 19, i === 3 ? '#ffd94d' : '#ffffff', 'right', 900);
  });

  const best = state.stats.best;
  if (best) {
    rr(ctx, x + 26, y + 344, w - 52, 96, 14);
    ctx.fillStyle = 'rgba(255,243,217,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,140,0.4)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    text(ctx, 'BEST CATCH OF THE DAY', x + 46, y + 368, 14, '#cfe3ea', 'left', 800);
    drawFish(ctx, x + 110, y + 408, 118, -0.08, best.species, { wiggle: 1.2 });
    text(ctx, `${best.species.name}`, x + 196, y + 398, 24, RARITY_COLORS[best.species.rarity], 'left', 900);
    text(ctx, `${best.kg.toFixed(1)} kg · worth ${best.value} coins`, x + 196, y + 426, 16, '#fff3d9', 'left', 700);
  }
  text(ctx, 'Press R for a new dawn — coins and gear carry over',
    x + w / 2, y + h - 30, 16, '#9fe3a8', 'center', 700);
}

// ---- entry point ------------------------------------------------------------

export function draw(ctx, state) {
  const pal = palette(state.dayT);
  drawSky(ctx, state, pal);
  drawSea(ctx, state, pal);
  drawPier(ctx, state);
  const tip = drawAngler(ctx, state);
  drawWaterAction(ctx, state, tip);
  drawHud(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.phase === 'end') drawEnd(ctx, state);
}
