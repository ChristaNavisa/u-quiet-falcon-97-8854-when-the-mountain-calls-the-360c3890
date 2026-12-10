// When the Mountain Calls — shared constants: layout, colours, regions, quests, gear.
// Every value here is a design decision of this game, not a copy of another roguelike.

export const VIEW = { width: 1280, height: 800 };
export const CELL_W = 16;
export const CELL_H = 20;
export const MAP_COLS = 60;
export const MAP_ROWS = 36;
export const MAP_X = 8;
export const MAP_Y = 30;
export const HUD_X = 984;
export const HUD_W = 288;

// Region grid: 3 columns x 3 rows of regions, numbered 1..9 row-major.
export const REGION_COLS = 3;
export const REGION_ROWS = 3;
export const REGION_W = 20;
export const REGION_H = 12;

export const REGION_NAMES = [
  'Low Meadow', 'Goat Track', 'Torch Cave',
  'Cloak Hollow', 'Wind Gap', 'Locked Shrine',
  'Herb Terrace', 'Chasm Crossing', 'High Summit',
];

// One quest per seed (seed % 3). Each quest names its goal tile, its tool and its victory line.
export const QUESTS = [
  {
    id: 'relic',
    name: 'Recover the Sun Relic',
    short: 'Sun Relic',
    goal: 'relic',
    goalName: 'the Sun Relic',
    goalTile: '*',
    need: 'key',
    needName: 'Iron Key',
    clue: 'The relic sleeps beyond the dark, behind a door only iron opens.',
    victory: 'THE SUN RELIC IS YOURS — the mountain lets you go.',
    intro: 'A relic sleeps on the High Summit. Find the clue, find the key, bring it home.',
  },
  {
    id: 'curse',
    name: 'Break the Stone Curse',
    short: 'Stone Curse',
    goal: 'curse',
    goalName: 'the Curse-Stone',
    goalTile: '!',
    need: 'torch',
    needName: 'Torch',
    clue: 'The curse-stone drinks the dark. Bring light, and speak the old word.',
    victory: 'THE CURSE BREAKS — stone turns to dust, the pass breathes again.',
    intro: 'A curse-stone sits on the High Summit. Light is the only key that fits it.',
  },
  {
    id: 'beast',
    name: 'Drive out the Pale Beast',
    short: 'Pale Beast',
    goal: 'beast',
    goalName: 'the Pale Beast',
    goalTile: 'B',
    need: 'spear',
    needName: 'Spear',
    clue: 'The Pale Beast fears only a sharp point and a steady hand.',
    victory: 'THE PALE BEAST FLEES — the summit is quiet, the pass is yours.',
    intro: 'A Pale Beast dens on the High Summit. Bring a spear, or bring your nerve.',
  },
];

// Gear: what it is, where it is found, what danger it opens.
export const GEAR = {
  torch: { name: 'Torch', glyph: 'T', color: '#ffb347', desc: 'Light for the dark shrine', short: 'light' },
  rope: { name: 'Rope', glyph: 'R', color: '#c9a86a', desc: 'Cross the chasm', short: 'cross chasm' },
  key: { name: 'Iron Key', glyph: 'K', color: '#e8e8e8', desc: 'Opens the locked shrine', short: 'opens shrine' },
  cloak: { name: 'Grey Cloak', glyph: 'C', color: '#9aa5b1', desc: 'Slip past the Stonefangs', short: 'slip past' },
  snare: { name: 'Snare Kit', glyph: 'S', color: '#a8d08d', desc: 'Trap a Stonefang (uses 1)', short: 'trap' },
  herbs: { name: 'Herbs', glyph: 'H', color: '#7ec850', desc: 'Heal 6 HP (press h)', short: 'heal +6 (h)' },
  spear: { name: 'Spear', glyph: 'P', color: '#d8d8f0', desc: 'Fight without fear', short: 'clean fights' },
  ration: { name: 'Ration', glyph: '%', color: '#e0a060', desc: 'A little food for the road', short: 'food' },
};

// Tile glyphs and colours. Walls are '#', floors '.', corridors '.', doors '+'.
export const TILE = {
  wall: { ch: '#', color: '#6b7280' },
  floor: { ch: '.', color: '#4b5563' },
  door: { ch: '+', color: '#c9a86a' },
  rockfall: { ch: '#', color: '#8b5a2b' },
  water: { ch: '~', color: '#4aa3df' },
  chasm: { ch: '=', color: '#7c3f58' },
  shrine: { ch: '!', color: '#ffd700' },
  clue: { ch: '?', color: '#7ee0ff' },
  relic: { ch: '*', color: '#ffd700' },
  player: { ch: '@', color: '#ffe14d' },
  wolf: { ch: 'w', color: '#e06c6c' },
  bat: { ch: 'b', color: '#b48ce0' },
  beast: { ch: 'B', color: '#ff5c5c' },
};

export const COLORS = {
  bg: '#0d1117',
  panel: '#11161d',
  panelEdge: '#2d3748',
  title: '#ffd700',
  text: '#d6deeb',
  dim: '#7a8699',
  danger: '#ff6b6b',
  good: '#7ec850',
  banner: '#ffb347',
  hp: '#e05252',
  hpBack: '#2a1214',
  encounter: '#1a2a3a',
};

export const PLAYER_HP = 20;
export const START_SEED = 7;
