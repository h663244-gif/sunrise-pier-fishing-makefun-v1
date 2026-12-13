// Sunrise Pier — Golden Catch: the game itself. One state object, advanced
// by update() each frame; render.js only reads it, input.js only pokes it
// through the action functions below.
//
// The loop: aim the cast, hold to charge the power meter, release to throw,
// watch fish shadows circle the bobber, strike when it plunges, then reel
// against a tension meter — hold to wind in, ease off when the fish runs,
// keep the needle in the green or the line snaps. Caught fish land in the
// log with a coin value; sell them at the shop and buy a better rod, bait
// and lure before noon ends the day.

import {
  DAY_SECONDS, DAY_START_MIN, DAY_END_MIN, HORIZON, PIER_DECK_Y, PIER_END_X,
  ROD_TIP, SPECIES, UPGRADES, W,
} from './config.js';
import { clamp, lerp, makeRng, pickWeighted, range } from './random.js';

export function createState(seed = 1) {
  return {
    seed,
    rng: makeRng(seed * 2654435761),
    t: 0,                    // animation clock, seconds
    dayT: 0,                 // 0 at sunrise, 1 at noon
    phase: 'aim',            // aim | power | cast | wait | bite | reel | caught | end
    shopOpen: false,
    frozen: false,           // staged screenshot scenes hold still
    angle: -0.72,            // cast launch angle, radians (up is negative)
    power: 0,                // 0..100 while the meter sweeps
    powerDir: 1,
    bobber: null,            // {x, y, vx, vy, landed, dip}
    shadows: [],             // fish silhouettes circling the bobber
    waitT: 0,                // time until the next nibble or bite
    nibblesLeft: 0,
    biteT: 0,                // hook window countdown
    hooked: null,            // the fish on the line during reel/caught
    castDist: 0,             // 0..1, how far the bobber landed
    catchCount: 0,
    log: [],                 // {species, kg, value, sold}
    coins: 0,
    upgrades: { rod: 0, bait: 0, lure: 0 },
    banner: null,            // {title, sub, until}
    splash: [],              // droplet particles {x,y,vx,vy,life}
    ripples: [],             // expanding rings {x,y,r,life}
    stats: { earned: 0, snapped: 0, escaped: 0, best: null },
    message: 'Aim with the mouse or ↑ ↓ — hold SPACE to charge your cast',
  };
}

export function clockMinutes(state) {
  return lerp(DAY_START_MIN, DAY_END_MIN, state.dayT);
}

export function unsoldValue(state) {
  return state.log.reduce((sum, e) => sum + (e.sold ? 0 : e.value), 0);
}

export function dayValue(state) {
  return state.coins + unsoldValue(state);
}

// The green band of the tension meter widens with each rod level.
export function tensionZone(state) {
  const rod = state.upgrades.rod;
  return { lo: 34 - rod * 5, hi: 74 + rod * 5 };
}

function banner(state, title, sub, seconds = 2.4) {
  state.banner = { title, sub, until: state.t + seconds };
}

function addSplash(state, x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    state.splash.push({
      x: x + range(state.rng, -8, 8),
      y,
      vx: range(state.rng, -70, 70) * power,
      vy: range(state.rng, -190, -60) * power,
      life: range(state.rng, 0.35, 0.8),
      r: range(state.rng, 1.6, 3.6),
    });
  }
  state.ripples.push({ x, y: y + 4, r: 8, life: 1 });
}

function rollFish(state) {
  const bait = state.upgrades.bait;
  const species = pickWeighted(state.rng, SPECIES, (sp) => {
    // Golden bait and a long cast both tilt the table toward rare fish.
    const rarityRank = SPECIES.indexOf(sp);
    return 1 + rarityRank * (bait * 0.55 + state.castDist * 0.5);
  });
  const kg = range(state.rng, species.kg[0], species.kg[1]);
  const value = Math.max(2, Math.round(kg * species.coinsPerKg));
  return { species, kg, value };
}

// ---- player actions -------------------------------------------------------

export function pressAction(state, sfx) {
  if (state.shopOpen || state.phase === 'end') return;
  if (state.phase === 'aim') {
    state.phase = 'power';
    state.power = 0;
    state.powerDir = 1;
    state.message = 'Release to cast — farther water hides rarer fish';
  } else if (state.phase === 'bite') {
    hookFish(state, sfx);
  } else if (state.phase === 'wait') {
    // Striking at nothing spooks the fish for a moment.
    state.waitT = Math.max(state.waitT, 1.6);
    state.message = 'Too soon! Wait for the bobber to plunge…';
    if (sfx) sfx.nibble();
  }
}

export function releaseAction(state, sfx) {
  if (state.phase !== 'power' || state.shopOpen) return;
  // Tuned so even a full-power cast lands left of the catch log panel.
  const speed = 210 + state.power * 2.8;
  state.bobber = {
    x: ROD_TIP.x,
    y: ROD_TIP.y,
    vx: Math.cos(state.angle) * speed,
    vy: Math.sin(state.angle) * speed,
    landed: false,
    dip: 0,
  };
  state.phase = 'cast';
  state.message = 'Away it goes…';
  if (sfx) sfx.cast();
}

function hookFish(state, sfx) {
  const fish = rollFish(state);
  const b = state.bobber;
  state.hooked = {
    ...fish,
    x: b.x,
    y: b.y + 26,
    dist: 100,               // metres of line still out, in percent
    tension: 48,
    struggleT: range(state.rng, 1.2, 2.2),
    struggling: false,
    dangerT: 0,
    wiggle: state.rng() * Math.PI * 2,
  };
  state.phase = 'reel';
  state.shadows = [];
  banner(state, `HOOKED! ${fish.species.name}`,
    'Hold SPACE to reel — keep the tension needle in the green!', 2.2);
  state.message = 'Hold to reel in · release when the fish runs';
  addSplash(state, b.x, b.y, 26, 1.3);
  if (sfx) { sfx.hook(); sfx.splash(); }
}

export function toggleShop(state, sfx) {
  if (state.phase === 'end') return;
  state.shopOpen = !state.shopOpen;
  if (sfx) sfx.click ? sfx.click() : sfx.nibble();
}

export function shopAction(state, id, sfx) {
  if (id === 'sell') {
    const value = unsoldValue(state);
    if (value <= 0) {
      if (sfx) sfx.denied();
      return;
    }
    for (const e of state.log) e.sold = true;
    state.coins += value;
    state.stats.earned += value;
    banner(state, `Sold the catch for ${value} coins`, 'The harbour shop thanks you', 2);
    if (sfx) sfx.coin();
    return;
  }
  const track = UPGRADES.find((u) => u.id === id);
  if (!track) return;
  const level = state.upgrades[id];
  if (level >= track.costs.length) {
    if (sfx) sfx.denied();
    return;
  }
  const cost = track.costs[level];
  if (state.coins < cost) {
    banner(state, 'Not enough coins', `The ${track.name} upgrade costs ${cost} — sell more fish`, 2);
    if (sfx) sfx.denied();
    return;
  }
  state.coins -= cost;
  state.upgrades[id] = level + 1;
  banner(state, `${track.name} upgraded to Lv ${level + 1}`, track.blurb, 2.2);
  if (sfx) sfx.buy();
}

export function restartDay(state) {
  const keep = {
    coins: state.coins,
    upgrades: { ...state.upgrades },
    seed: state.seed + 1,
  };
  const fresh = createState(keep.seed);
  fresh.coins = keep.coins;
  fresh.upgrades = keep.upgrades;
  fresh.message = 'A new dawn on the pier — hold SPACE to charge your cast';
  return fresh;
}

// ---- per-frame update -----------------------------------------------------

export function update(state, dt, held, sfx) {
  if (state.frozen) return;
  state.t += dt;

  // Particles and rings always drift, whatever the phase.
  for (const p of state.splash) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  state.splash = state.splash.filter((p) => p.life > 0);
  for (const r of state.ripples) {
    r.life -= dt * 0.7;
    r.r += 46 * dt;
  }
  state.ripples = state.ripples.filter((r) => r.life > 0);
  if (state.banner && state.t > state.banner.until) state.banner = null;

  if (state.shopOpen) return; // the shop pauses the morning

  if (state.phase !== 'end') {
    state.dayT = clamp(state.dayT + dt / DAY_SECONDS, 0, 1);
    if (state.dayT >= 1) {
      state.phase = 'end';
      state.shopOpen = false;
      banner(state, 'Noon — the day is done', 'Press R for a new dawn', 99);
      if (sfx) sfx.dayEnd();
      return;
    }
  }

  switch (state.phase) {
    case 'power': {
      state.power += state.powerDir * dt * 130;
      if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'cast': {
      const b = state.bobber;
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const waterY = waterSurfaceY(b.x);
      if (b.y >= waterY) {
        b.x = clamp(b.x, PIER_END_X + 120, 985);
        b.y = waterSurfaceY(b.x);
        b.landed = true;
        state.castDist = clamp((b.x - PIER_END_X) / (W - 260 - PIER_END_X), 0, 1);
        state.phase = 'wait';
        const lure = state.upgrades.lure;
        state.waitT = range(state.rng, 2.4, 5.2) * (1 - lure * 0.16);
        state.nibblesLeft = Math.floor(range(state.rng, 0, 3));
        state.shadows = [0, 1, 2].map((i) => ({
          x: b.x + range(state.rng, -260, 260),
          y: waterY + range(state.rng, 34, 96),
          dir: i % 2 ? 1 : -1,
          speed: range(state.rng, 26, 52),
          len: range(state.rng, 52, 96),
          phase: state.rng() * Math.PI * 2,
        }));
        state.message = 'Fish are circling… strike when the bobber plunges!';
        addSplash(state, b.x, b.y, 16, 0.9);
        if (sfx) sfx.splash();
      }
      break;
    }
    case 'wait': {
      const b = state.bobber;
      b.y = waterSurfaceY(b.x) + Math.sin(state.t * 2.2) * 2.5 + (b.dip || 0);
      b.dip = Math.max(0, (b.dip || 0) - dt * 26);
      for (const s of state.shadows) {
        // Shadows drift toward the bobber, then veer away and come back.
        const targetX = b.x + Math.sin(state.t * 0.7 + s.phase) * 90;
        s.x += clamp(targetX - s.x, -1, 1) * s.speed * dt;
        s.dir = targetX >= s.x ? 1 : -1;
        s.y += Math.sin(state.t * 1.7 + s.phase) * 9 * dt;
      }
      state.waitT -= dt;
      if (state.waitT <= 0) {
        if (state.nibblesLeft > 0) {
          state.nibblesLeft--;
          b.dip = 9;
          state.waitT = range(state.rng, 0.9, 1.9);
          state.message = 'A nibble… not yet, not yet…';
          addSplash(state, b.x, b.y, 5, 0.5);
          if (sfx) sfx.nibble();
        } else {
          state.phase = 'bite';
          state.biteT = 0.85 + state.upgrades.lure * 0.22;
          b.dip = 20;
          state.message = 'NOW! Press SPACE to strike!';
          addSplash(state, b.x, b.y, 18, 1.1);
          if (sfx) sfx.bite();
        }
      }
      break;
    }
    case 'bite': {
      const b = state.bobber;
      b.y = waterSurfaceY(b.x) + 16 + Math.sin(state.t * 26) * 3;
      state.biteT -= dt;
      if (state.biteT <= 0) {
        state.phase = 'wait';
        state.waitT = range(state.rng, 2.0, 4.0);
        state.nibblesLeft = Math.floor(range(state.rng, 0, 2));
        state.stats.escaped++;
        state.message = 'It slipped the hook… wait for the next bite';
        banner(state, 'Too slow — it got away', 'Strike the moment the bobber plunges', 1.8);
      }
      break;
    }
    case 'reel': {
      const h = state.hooked;
      const zone = tensionZone(state);
      h.wiggle += dt * (h.struggling ? 16 : 8);
      h.struggleT -= dt;
      if (h.struggleT <= 0) {
        h.struggling = !h.struggling;
        h.struggleT = h.struggling
          ? range(state.rng, 0.7, 1.5)
          : range(state.rng, 1.1, 2.4) / h.species.fight;
        if (h.struggling && sfx) sfx.strain();
      }
      const fight = h.species.fight;
      if (held) {
        h.dist -= dt * (13 + state.upgrades.rod * 2.5) * (h.struggling ? 0.45 : 1);
        h.tension += dt * (h.struggling ? 34 * fight : 17);
        if (Math.random() < dt * 9 && sfx) sfx.reelTick();
      } else {
        h.tension -= dt * 30;
        h.dist += dt * (h.struggling ? 6.5 * fight : 1.6);
      }
      if (h.struggling && !held) h.tension += dt * 7 * fight;
      h.tension = clamp(h.tension, 0, 100);
      h.dist = clamp(h.dist, 0, 118);

      // The fish hangs on the line between bobber point and pier, closer
      // and higher as the line comes in.
      const near = 1 - h.dist / 100;
      h.x = lerp(state.bobber.x, PIER_END_X + 92, clamp(near, 0, 1));
      h.y = lerp(state.bobber.y + 30, PIER_DECK_Y + 58, clamp(near, 0, 1))
        + Math.sin(h.wiggle) * 7;
      if (state.rng() < dt * 6) addSplash(state, h.x, waterSurfaceY(h.x), 4, 0.8);

      if (h.tension >= 97) {
        h.dangerT += dt;
        if (h.dangerT > 0.55) {
          state.stats.snapped++;
          banner(state, 'The line snapped!', `The ${h.species.name} is gone — ease off when it runs`, 2.4);
          state.hooked = null;
          state.bobber = null;
          state.phase = 'aim';
          state.message = 'Re-rigged and ready — hold SPACE to cast again';
          if (sfx) sfx.snap();
          break;
        }
      } else {
        h.dangerT = Math.max(0, h.dangerT - dt * 2);
      }
      if (h.dist >= 117) {
        state.stats.escaped++;
        banner(state, 'It shook free!', 'Keep some tension on — never let the line go slack', 2.4);
        state.hooked = null;
        state.bobber = null;
        state.phase = 'aim';
        state.message = 'Hold SPACE to cast again';
        break;
      }
      if (h.dist <= 0) landFish(state, sfx);
      else if (h.tension > zone.hi) state.message = 'Too tight! Release to ease the tension';
      else if (h.tension < zone.lo) state.message = 'Too slack! Hold to wind the fish in';
      else state.message = 'Perfect tension — keep it in the green!';
      break;
    }
    case 'caught': {
      const h = state.hooked;
      h.caughtT += dt;
      const k = clamp(h.caughtT / 0.85, 0, 1);
      // A happy arc from the water into the bucket on the pier.
      h.x = lerp(h.fromX, 196, k);
      h.y = lerp(h.fromY, PIER_DECK_Y - 26, k) - Math.sin(k * Math.PI) * 150;
      h.angle = lerp(-0.5, 0.9, k);
      if (h.caughtT > 2.1) {
        state.hooked = null;
        state.bobber = null;
        state.phase = 'aim';
        state.message = 'Hold SPACE to cast again · B for the harbour shop';
      }
      break;
    }
    default:
      break;
  }
}

function landFish(state, sfx) {
  const h = state.hooked;
  const entry = {
    species: h.species,
    kg: Math.round(h.kg * 10) / 10,
    value: h.value,
    sold: false,
  };
  state.log.push(entry);
  state.catchCount++;
  if (!state.stats.best || entry.value > state.stats.best.value) {
    state.stats.best = entry;
  }
  h.fromX = h.x;
  h.fromY = h.y;
  h.caughtT = 0;
  h.angle = -0.5;
  state.phase = 'caught';
  banner(state, `Caught a ${h.species.name}!`,
    `${entry.kg.toFixed(1)} kg · worth ${entry.value} coins at the shop`, 2.1);
  state.message = 'Into the bucket it goes!';
  addSplash(state, h.x, waterSurfaceY(h.x), 30, 1.4);
  if (sfx) { sfx.caught(); sfx.splash(); }
}

// The sea surface is a gentle slope of perspective: nearer (lower) water
// belongs to casts that land short. Kept in one place so bobber, fish and
// render all agree where "the water" is.
export function waterSurfaceY(x) {
  const t = clamp((x - PIER_END_X) / (W - PIER_END_X), 0, 1);
  return lerp(560, HORIZON + 118, t * t * 0.4 + t * 0.6);
}
