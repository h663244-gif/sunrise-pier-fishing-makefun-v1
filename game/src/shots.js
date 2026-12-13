// Staged scenes for the entry screenshots, reached with ?shot=<name>&seed=1.
// Each one sets up genuine game state — a fish on the line, a counted catch,
// log entries with coin values, the shop open — then freezes the clock so
// the render is identical every time. Every shot keeps the water, the line,
// the hooked fish, the catch tally and the log or shop in frame.

import { SPECIES } from './config.js';

function entry(id, kg, sold = false) {
  const species = SPECIES.find((s) => s.id === id);
  return { species, kg, value: Math.max(2, Math.round(kg * species.coinsPerKg)), sold };
}

function hooked(state, id, kg, x, y, angle, tension, dist) {
  const species = SPECIES.find((s) => s.id === id);
  state.hooked = {
    species,
    kg,
    value: Math.max(2, Math.round(kg * species.coinsPerKg)),
    x, y, angle, tension, dist,
    struggleT: 1, struggling: tension > 75, dangerT: 0, wiggle: 2.1,
  };
  state.bobber = { x: x + 40, y: y - 30, vx: 0, vy: 0, landed: true, dip: 0 };
}

function spray(state, cx, cy) {
  state.splash = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI - Math.PI * 0.08;
    const d = 26 + ((i * 37) % 64);
    state.splash.push({
      x: cx + Math.cos(a) * d * 1.5,
      y: cy - Math.abs(Math.sin(a)) * d * 0.9 - (i % 5) * 4,
      vx: 0, vy: 0, life: 0.75, r: 2 + (i % 3),
    });
  }
  state.ripples = [
    { x: cx, y: cy + 26, r: 62, life: 0.9 },
    { x: cx - 58, y: cy + 30, r: 36, life: 0.7 },
    { x: cx + 66, y: cy + 30, r: 42, life: 0.8 },
  ];
}

export function applyShot(state, name) {
  state.frozen = true;
  state.t = 12.35;

  if (name === 'cover') {
    // First light, and the legendary Golden Koi is on the line.
    state.dayT = 0.07;
    state.phase = 'reel';
    state.coins = 214;
    state.upgrades = { rod: 1, bait: 1, lure: 0 };
    state.log = [
      entry('sardine', 0.4, true), entry('mackerel', 1.1, true),
      entry('seabass', 2.8), entry('mackerel', 0.9),
      entry('snapper', 3.4), entry('seabass', 2.1),
    ];
    state.catchCount = state.log.length;
    hooked(state, 'koi', 5.6, 828, 506, -0.5, 57, 38);
    state.banner = {
      title: 'HOOKED! Golden Koi',
      sub: 'Hold SPACE to reel — keep the tension needle in the green!',
      until: Infinity,
    };
    state.message = 'Perfect tension — keep it in the green!';
    spray(state, 828, 548);
  } else if (name === 'reel') {
    // Mid-morning: a Blue Marlin runs and the needle kisses the red.
    state.dayT = 0.42;
    state.phase = 'reel';
    state.coins = 386;
    state.upgrades = { rod: 1, bait: 2, lure: 1 };
    state.log = [
      entry('mackerel', 1.2, true), entry('seabass', 3.1, true),
      entry('snapper', 4.2), entry('seabass', 2.4),
      entry('mackerel', 1.3), entry('snapper', 2.9), entry('koi', 3.1),
    ];
    state.catchCount = 9;
    hooked(state, 'marlin', 32.5, 808, 498, -0.27, 85, 64);
    state.banner = {
      title: 'The Blue Marlin runs!',
      sub: 'Ease off the reel or the line will snap',
      until: Infinity,
    };
    state.message = 'Too tight! Release to ease the tension';
    spray(state, 808, 538);
  } else if (name === 'shop') {
    // The harbour shop, opened mid-fight with a Sea Bass still on the line.
    state.dayT = 0.3;
    state.phase = 'wait';
    state.shopOpen = true;
    state.coins = 428;
    state.upgrades = { rod: 1, bait: 1, lure: 0 };
    state.log = [
      entry('sardine', 0.5, true), entry('seabass', 3.6),
      entry('snapper', 3.9), entry('mackerel', 1.2),
      entry('seabass', 2.7), entry('koi', 2.8),
    ];
    state.catchCount = 8;
    hooked(state, 'seabass', 3.3, 606, 552, -0.36, 52, 44);
    state.message = 'The shop pauses the morning — your fish waits on the line';
    spray(state, 606, 590);
  } else if (name === 'end') {
    // Noon summary, with one last Golden Koi still fighting on the line.
    state.dayT = 0.985;
    state.phase = 'end';
    state.coins = 612;
    state.upgrades = { rod: 2, bait: 2, lure: 1 };
    state.log = [
      entry('seabass', 3.4, true), entry('snapper', 4.6, true),
      entry('mackerel', 1.3), entry('seabass', 2.9),
      entry('snapper', 3.2), entry('koi', 3.2), entry('seabass', 4.1),
    ];
    state.catchCount = 11;
    state.stats = {
      earned: 612, snapped: 1, escaped: 2,
      best: entry('koi', 3.2),
    };
    hooked(state, 'koi', 4.4, 836, 526, -0.46, 61, 30);
    state.message = 'Noon — press R for a new dawn';
    spray(state, 836, 566);
  }
  return state;
}
