// Sunrise Pier — Golden Catch: shared constants, species table and shop layout.
// Everything the other modules agree on lives here so render, world and input
// never drift apart (the shop button rectangles are the classic example).

export const W = 1280;
export const H = 720;
export const HORIZON = 318;          // where sky meets sea
export const PIER_DECK_Y = 486;      // top surface of the wooden pier
export const PIER_END_X = 452;       // pier reaches this far into the water
export const ROD_HANDLE = { x: 372, y: 424 };
export const ROD_TIP = { x: 588, y: 288 };
export const DAY_SECONDS = 240;      // one sunrise-to-noon day, real seconds
export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 12 * 60;  // 12:00

// Fish you can hook off the pier. `weight` is the rarity roll weight before
// bait and cast-distance bonuses; value is coins per kilogram.
export const SPECIES = [
  {
    id: 'sardine', name: 'Sardine', rarity: 'Common', weight: 46,
    kg: [0.1, 0.5], coinsPerKg: 14, len: 74, fight: 0.55,
    body: '#b9d2dd', belly: '#eef6f8', fin: '#7fa6b8', mark: '#5d8698', pattern: 'plain',
  },
  {
    id: 'mackerel', name: 'Mackerel', rarity: 'Common', weight: 30,
    kg: [0.4, 1.4], coinsPerKg: 22, len: 104, fight: 0.8,
    body: '#3f8f8a', belly: '#e8f3ec', fin: '#256a66', mark: '#17494d', pattern: 'stripes',
  },
  {
    id: 'seabass', name: 'Sea Bass', rarity: 'Uncommon', weight: 15,
    kg: [1.2, 4.5], coinsPerKg: 34, len: 138, fight: 1.05,
    body: '#7d9b76', belly: '#eef2df', fin: '#4f6d4a', mark: '#3c5538', pattern: 'scales',
  },
  {
    id: 'snapper', name: 'Red Snapper', rarity: 'Rare', weight: 6,
    kg: [1.8, 6.0], coinsPerKg: 52, len: 146, fight: 1.25,
    body: '#e2604d', belly: '#fbe3d3', fin: '#b23a2e', mark: '#8f2a20', pattern: 'scales',
  },
  {
    id: 'koi', name: 'Golden Koi', rarity: 'Legendary', weight: 2.2,
    kg: [2.5, 7.5], coinsPerKg: 120, len: 158, fight: 1.45,
    body: '#f6b73c', belly: '#fff3cf', fin: '#e07f2e', mark: '#c75b16', pattern: 'spots',
  },
  {
    id: 'marlin', name: 'Blue Marlin', rarity: 'Epic', weight: 0.8,
    kg: [18, 55], coinsPerKg: 46, len: 236, fight: 1.8,
    body: '#2c5f9e', belly: '#dcecf7', fin: '#1a3f6e', mark: '#122c4f', pattern: 'plain', bill: true,
  },
];

export const RARITY_COLORS = {
  Common: '#cfe3ea',
  Uncommon: '#9fe3a8',
  Rare: '#ffb3a0',
  Epic: '#a9c8ff',
  Legendary: '#ffd94d',
};

// Three upgrade tracks, three levels each. Costs are in coins earned by
// selling the day's catch at the shop.
export const UPGRADES = [
  {
    id: 'rod', name: 'Carbon Rod', icon: 'rod',
    blurb: 'Wider green zone',
    costs: [60, 140, 300],
  },
  {
    id: 'bait', name: 'Golden Bait', icon: 'bait',
    blurb: 'Rarer fish take the bait',
    costs: [50, 120, 260],
  },
  {
    id: 'lure', name: 'Singing Lure', icon: 'lure',
    blurb: 'Faster bites, surer hooks',
    costs: [40, 100, 220],
  },
];

// The shop panel and its clickable rows. Render draws exactly these
// rectangles and input hit-tests exactly these rectangles.
export const SHOP_PANEL = { x: 692, y: 92, w: 572, h: 512 };
export const SHOP_ROWS = [
  { id: 'sell', y: 196, h: 74 },
  { id: 'rod', y: 286, h: 74 },
  { id: 'bait', y: 368, h: 74 },
  { id: 'lure', y: 450, h: 74 },
];
export const SHOP_ROW_X = SHOP_PANEL.x + 22;
export const SHOP_ROW_W = SHOP_PANEL.w - 44;

// The always-visible catch log on the right edge of the screen.
export const LOG_PANEL = { x: 1006, y: 84, w: 258, h: 392 };

export function fmtClock(minutes) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function fmtCoins(n) {
  return Math.round(n).toLocaleString('en-US');
}
