// Every tuning number, colour and layout rectangle for Sunnypatch Garden in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Days in one season; four seasons make one year of 28 days. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** The garden bed grid: 4 columns by 3 rows of plots. */
export const GARDEN = { x: 20, y: 76, cols: 4, rows: 3, plotWidth: 208, plotHeight: 168, gap: 10 };
export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

/** Top bar, bottom bar and right-hand panel geometry. */
export const TOPBAR = { height: 64 };
export const BOTTOMBAR = { y: 612, height: 92 };
export const PANEL = { x: 896, y: 76, width: 364, height: 628 };

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', short: 'Hoe', key: '1', hint: 'Till a grass plot' },
  { id: 'can', name: 'Watering Can', short: 'Can', key: '2', hint: 'Water a plot' },
  { id: 'hand', name: 'Hand', short: 'Hand', key: '3', hint: 'Pull weeds, shoo pests' },
  { id: 'sickle', name: 'Sickle', short: 'Sickle', key: '4', hint: 'Harvest a ripe crop' },
  { id: 'shovel', name: 'Shovel', short: 'Shovel', key: '5', hint: 'Uproot a crop' },
];

export const UPGRADES = [
  { id: 'bigcan', name: 'Big Can', cost: 60, desc: 'Can holds 160 water' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 120, desc: 'Waters every plot each dawn' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 80, desc: 'Pests visit far less' },
  { id: 'compost', name: 'Compost Bin', cost: 100, desc: 'Crops grow 35% faster' },
];

export const QUESTS = [
  { id: 'plant4', text: 'First Sprouts: plant 4 crops', target: 4, reward: 15, kind: 'planted' },
  { id: 'water6', text: 'Water Works: water 6 plots', target: 6, reward: 15, kind: 'watered' },
  { id: 'harvest5', text: 'First Harvest: gather 5 crops', target: 5, reward: 20, kind: 'harvested' },
  { id: 'earn60', text: 'Market Day: earn 60 coins selling', target: 60, reward: 25, kind: 'earned' },
  { id: 'variety3', text: 'Season Master: harvest 3 kinds in one season', target: 3, reward: 30, kind: 'variety' },
  { id: 'harvest12', text: 'Bountiful: gather 12 crops', target: 12, reward: 40, kind: 'harvested' },
];

export const WATER = { start: 100, max: 100, bigMax: 160, perWater: 12, perWaterBig: 10, moisturePerWater: 45 };
export const START_COINS = 40;
export const START_SEEDS = { carrot: 3, lettuce: 3, tomato: 2, strawberry: 1 };

export const PALETTE = {
  backdrop: '#20291f',
  sky: '#bfe3c0',
  skySummer: '#cfeecf',
  skyAutumn: '#f2d8a7',
  skyWinter: '#dfe9ef',
  grass: '#7cb45a',
  grassDark: '#63994a',
  soil: '#8a5a33',
  soilWet: '#5f3d22',
  soilDry: '#a97a4b',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  panelDark: '#f3e6c8',
  ink: '#2e3a24',
  muted: '#6b7a5e',
  accent: '#e07840',
  accentDark: '#b85a28',
  gold: '#e9b949',
  blue: '#4a90c2',
  red: '#d94f3d',
  green: '#4e9a3d',
  white: '#ffffff',
  shadow: 'rgba(30, 45, 25, 0.25)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season earnings are kept between visits (this browser only). */
export const BEST_KEY = 'sunnypatch-garden.best';
