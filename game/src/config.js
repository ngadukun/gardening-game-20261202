// Every tuning number and colour in one place. The garden is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One garden day, in seconds of play. Seven days, then the season ends. */
export const DAY_SECONDS = 45;
export const DAYS = 7;

/** The bed grid: 6 columns x 4 rows, laid out in the garden area. */
export const GRID = { cols: 6, rows: 4, x: 56, y: 148, bedW: 128, bedH: 104, gapX: 16, gapY: 14 };

/** The well the player clicks to refill the watering can. */
export const WELL = { x: 56, y: 648, w: 120, h: 52 };

/** Sidebar (seed shop, tools, harvest) on the right. */
export const SIDE = { x: 948, y: 132, w: 300 };

/** Four crops. price = what a seed costs, sell = coins a harvested crop pays,
 *  grow = watered seconds each growth stage needs. */
export const CROPS = [
  { id: 'tomato', name: 'Tomato', key: '1', price: 5, sell: 12, grow: 7, leaf: '#3f9e4d', fruit: '#e2483d', seedCount: 2 },
  { id: 'carrot', name: 'Carrot', key: '2', price: 4, sell: 9, grow: 6, leaf: '#57b25e', fruit: '#ef8f2e', seedCount: 2 },
  { id: 'pumpkin', name: 'Pumpkin', key: '3', price: 8, sell: 20, grow: 9, leaf: '#2f7d3a', fruit: '#f08a1d', seedCount: 1 },
  { id: 'sunflower', name: 'Sunflower', key: '4', price: 6, sell: 15, grow: 8, leaf: '#4c9a45', fruit: '#f6c945', seedCount: 2 },
];

/** Watering: tank capacity, cost of one watering, how long a watering keeps a bed wet. */
export const WATER = { tank: 100, cost: 20, wetSeconds: 14 };

export const START_COINS = 20;

export const SNAIL = { spawnMin: 18, spawnMax: 32, crawlSeconds: 9, radius: 16 };
export const BEES = 3;

export const PALETTE = {
  backdrop: '#241a2e',
  skyTop: '#3a2b52',
  skyMid: '#c96f4a',
  skyLow: '#e8a35c',
  sun: '#ffd97a',
  moon: '#f2ead8',
  soil: '#6b4a2f',
  soilWet: '#4e3018',
  soilEdge: '#8a6742',
  grass: '#4a6b35',
  grassDark: '#3c5a2c',
  panel: '#2e2138',
  panelEdge: '#4a3560',
  text: '#f7ead7',
  muted: '#c9b3a0',
  coin: '#f6c945',
  water: '#5fb8e8',
  danger: '#e2483d',
  ripe: '#ffe9a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-senja.best';
