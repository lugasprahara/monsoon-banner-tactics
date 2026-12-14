// Monsoon Banner — shared tuning, palette, classes, terrain and campaign data.
// Everything gameplay-facing lives here so world.js stays about rules and
// render.js stays about drawing.

export const VIEW = { w: 1280, h: 720 };
export const BOARD = { cols: 12, rows: 8, tile: 62, x: 232, y: 132 };
export const PANEL = { leftX: 16, leftW: 200, rightX: 992, rightW: 272, topY: 132 };

export const PALETTE = {
  deepSea: '#073b4c', sea: '#0b5a6b', seaFoam: '#9fd8d2', ink: '#06222e',
  panel: 'rgba(6,42,54,0.92)', panelSoft: 'rgba(10,64,78,0.88)',
  gold: '#f2c14e', goldSoft: '#ffe3a3', cream: '#fff3d6', muted: '#b9d6d2',
  coral: '#ef6351', coralDark: '#b63a2e', teal: '#18a999', emerald: '#2e9e62',
  moveBlue: 'rgba(72,169,255,0.45)', attackRed: 'rgba(239,99,81,0.5)',
  healGreen: 'rgba(94,230,160,0.5)', cursor: '#ffe3a3',
};

export const TERRAIN = {
  '.': { key: 'meadow', name: 'Meadow', cost: 1, def: 0, evade: 0, passable: true, color: '#58a65c', edge: '#3f7d45' },
  'T': { key: 'terrace', name: 'Rice terrace', cost: 1, def: 1, evade: 5, passable: true, color: '#7fbf4d', edge: '#5d9436' },
  'F': { key: 'bamboo', name: 'Bamboo grove', cost: 2, def: 1, evade: 20, passable: true, color: '#2f7d4f', edge: '#1f5c39' },
  'H': { key: 'hill', name: 'Hill', cost: 2, def: 1, evade: 10, passable: true, color: '#b59a5e', edge: '#8f7743', height: 1 },
  'R': { key: 'ruin', name: 'Old ruin', cost: 1, def: 2, evade: 10, passable: true, color: '#9a9484', edge: '#6f6a5c' },
  'V': { key: 'village', name: 'Village', cost: 1, def: 2, evade: 10, passable: true, color: '#c98f4e', edge: '#9a6a35', heal: 3 },
  '=': { key: 'bridge', name: 'Bridge', cost: 1, def: 0, evade: 0, passable: true, color: '#a9743f', edge: '#7c5228' },
  '~': { key: 'water', name: 'Deep water', cost: 99, def: 0, evade: 0, passable: false, color: '#0e6e8c', edge: '#0a546e' },
  'A': { key: 'ash', name: 'Ash field', cost: 1, def: 0, evade: -10, passable: true, color: '#6d625e', edge: '#4c4340' },
};

export const CLASSES = {
  spear: {
    key: 'spear', name: 'Spear Keeper', short: 'Spear', side: 'player',
    hp: 34, move: 4, rangeMin: 1, rangeMax: 1, atk: 12, def: 4, speed: 7,
    ability: { key: 'thrust', name: 'Piercing Thrust', cooldown: 3, rangeMin: 1, rangeMax: 2,
      desc: 'Strike at range 1-2 for +5 damage. Ignores terrain defence.' },
    color: '#18a999', trim: '#f2c14e', skin: '#c98a5e', blurb: 'Front line. Counters hard.',
  },
  archer: {
    key: 'archer', name: 'Kite Archer', short: 'Archer', side: 'player',
    hp: 24, move: 4, rangeMin: 2, rangeMax: 3, atk: 11, def: 2, speed: 9,
    ability: { key: 'rain', name: 'Kite Rain', cooldown: 4, rangeMin: 2, rangeMax: 4, aoe: 'cross',
      desc: 'Arrows fall in a cross at range 2-4 for 7 damage.' },
    color: '#2e9e62', trim: '#ffe3a3', skin: '#a96f45', blurb: 'Long reach from the terraces.',
  },
  tide: {
    key: 'tide', name: 'Tide Caller', short: 'Tide', side: 'player',
    hp: 27, move: 4, rangeMin: 1, rangeMax: 2, atk: 10, def: 2, speed: 8,
    ability: { key: 'mend', name: 'Mending Tide', cooldown: 2, rangeMin: 0, rangeMax: 2, heal: 12,
      desc: 'Heal an ally (or self) within 2 tiles for 12 HP.' },
    color: '#1d8fb8', trim: '#c9f2ff', skin: '#8a5a38', blurb: 'Healer with a water bolt.',
  },
  ember: {
    key: 'ember', name: 'Ember Smith', short: 'Ember', side: 'player',
    hp: 29, move: 3, rangeMin: 1, rangeMax: 2, atk: 11, def: 3, speed: 5,
    ability: { key: 'bomb', name: 'Cinder Bomb', cooldown: 4, rangeMin: 2, rangeMax: 3, aoe: 'square',
      desc: 'Lob a bomb: 9 damage to every foe in a 3x3 blast.' },
    color: '#e08a2e', trim: '#5b3a1e', skin: '#b57a4a', blurb: 'Slow, stubborn, explosive.',
  },
  banner: {
    key: 'banner', name: 'Banner Runner', short: 'Banner', side: 'player',
    hp: 27, move: 6, rangeMin: 1, rangeMax: 1, atk: 9, def: 3, speed: 11,
    ability: { key: 'rally', name: 'Raise the Banner', cooldown: 4, rangeMin: 0, rangeMax: 0,
      desc: 'Adjacent allies gain +3 attack and +2 defence for 2 rounds.' },
    color: '#f2c14e', trim: '#0b5a6b', skin: '#c98a5e', blurb: 'Fastest feet in the company.',
  },
  raider: {
    key: 'raider', name: 'Ash Raider', short: 'Raider', side: 'enemy',
    hp: 20, move: 4, rangeMin: 1, rangeMax: 1, atk: 8, def: 2, speed: 6,
    ability: null, color: '#ef6351', trim: '#3a2a28', skin: '#9c6a4a', blurb: 'Burns what the rain spared.',
  },
  cinder: {
    key: 'cinder', name: 'Cinder Archer', short: 'Cinder', side: 'enemy',
    hp: 16, move: 4, rangeMin: 2, rangeMax: 3, atk: 8, def: 1, speed: 8,
    ability: null, color: '#c94f6d', trim: '#2e2a33', skin: '#8a5a38', blurb: 'Fire arrows over the water.',
  },
  brute: {
    key: 'brute', name: 'Ash Brute', short: 'Brute', side: 'enemy',
    hp: 34, move: 3, rangeMin: 1, rangeMax: 1, atk: 12, def: 4, speed: 4,
    ability: null, color: '#8e3b46', trim: '#f2c14e', skin: '#7c4f33', blurb: 'A walking siege ram.',
  },
  captain: {
    key: 'captain', name: 'Ash Captain', short: 'Captain', side: 'enemy',
    hp: 42, move: 4, rangeMin: 1, rangeMax: 2, atk: 13, def: 5, speed: 9,
    ability: { key: 'emberfall', name: 'Emberfall', cooldown: 4, rangeMin: 1, rangeMax: 3, aoe: 'cross',
      desc: 'Calls burning ash down in a cross.' },
    color: '#5e2434', trim: '#ff9d5c', skin: '#a96f45', blurb: 'Commands the raiding fleet.',
  },
};

export const SQUAD_ORDER = ['spear', 'archer', 'tide', 'ember', 'banner'];
export const SQUAD_NAMES = { spear: 'Damar', archer: 'Sinta', tide: 'Laras', ember: 'Bimo', banner: 'Rara' };

export const MISSIONS = [
  {
    id: 'terraces', name: 'Mission 1 · The Terraces at Dawn', short: 'The Terraces at Dawn',
    objective: 'Rout the Ash Raiders', kind: 'rout',
    intro: 'Raiders came with the first rain, torches wrapped in oilcloth. Hold the rice terraces and drive them back to their boats.',
    map: [
      '..TT~~..FF..',
      '.VTT~~.F..A.',
      '..T.=~~..AA.',
      '.F..==..H.A.',
      '..HH~~...AA.',
      '.F..~~.RR...',
      '..TT~~.R..V.',
      '....~~......',
    ],
    squad: [[1, 3], [0, 2], [1, 5], [0, 5], [2, 4]],
    foes: [['raider', 8, 2], ['raider', 9, 4], ['cinder', 10, 1], ['raider', 8, 5], ['cinder', 10, 6], ['brute', 9, 3]],
  },
  {
    id: 'village', name: 'Mission 2 · Hold the Village', short: 'Hold the Village',
    objective: 'Defend the village for 5 rounds', kind: 'defend', rounds: 5,
    intro: 'The granary feeds three islands through the monsoon. Keep the raiders off the village tiles until the tide turns.',
    map: [
      '.FF....AA...',
      '..F.VV...A..',
      '....VV..HH..',
      '.TT....H....',
      '..T..RR...F.',
      '.F...R....F.',
      '....TT..AA..',
      '..~~....~~..',
    ],
    squad: [[3, 3], [2, 1], [4, 5], [3, 6], [5, 4]],
    foes: [['raider', 9, 1], ['raider', 10, 3], ['cinder', 11, 2], ['brute', 9, 4], ['raider', 8, 6], ['cinder', 10, 6], ['raider', 11, 5]],
  },
  {
    id: 'ruins', name: 'Mission 3 · Bells in the Ruin', short: 'Bells in the Ruin',
    objective: 'Defeat the Ash Captain', kind: 'captain',
    intro: 'A captain has claimed the old bell ruin above the channel. Break her guard and the fleet loses its signal.',
    map: [
      '..F..RR..F..',
      '.F..RHH R...'.replace(' ', '.'),
      '....HHH..AA.',
      '.TT..R...A..',
      '..T~~~~==...',
      '.F..~~~~.F..',
      '....==..TT..',
      '.V......TT..',
    ],
    squad: [[1, 6], [0, 7], [2, 7], [1, 5], [3, 6]],
    foes: [['raider', 7, 3], ['cinder', 9, 1], ['brute', 8, 3], ['raider', 10, 4], ['cinder', 11, 2], ['captain', 7, 1], ['raider', 5, 2]],
  },
  {
    id: 'volcano', name: 'Mission 4 · Banner over Ash', short: 'Banner over Ash',
    objective: 'Defeat the Ash Captain and rout her guard', kind: 'boss',
    intro: 'The last fleet beaches under the volcano. Raise the gold banner where every boat in the strait can see it.',
    map: [
      '.AA..HH..AA.',
      '..A.HHHH.A..',
      '.F...RR...F.',
      '....R..R....',
      '.TT......TT.',
      '..T..VV..T..',
      '.F...VV...F.',
      '....~~~~....',
    ],
    squad: [[4, 6], [3, 5], [3, 7], [6, 6], [7, 5]],
    foes: [['brute', 3, 2], ['raider', 8, 3], ['cinder', 2, 1], ['cinder', 9, 1], ['raider', 4, 3], ['brute', 7, 2], ['captain', 5, 1], ['raider', 6, 3]],
  },
];

export const UPGRADES = [
  { key: 'vigor', name: 'Monsoon Vigor', desc: 'Whole squad: +4 max HP and heal 8 now.', icon: 'heart' },
  { key: 'edges', name: 'Sharpened Edges', desc: 'Whole squad: +1 attack for the campaign.', icon: 'blade' },
  { key: 'sandals', name: 'Woven Sandals', desc: 'Whole squad: +1 move for the campaign.', icon: 'wind' },
  { key: 'lacquer', name: 'Lacquered Shields', desc: 'Whole squad: +1 defence for the campaign.', icon: 'shield' },
  { key: 'drills', name: 'Banner Drills', desc: 'Whole squad: +2 speed (earlier turns).', icon: 'flag' },
  { key: 'herbs', name: 'Village Herbs', desc: 'Heal the whole squad to full.', icon: 'leaf' },
];

export const BUTTONS = {
  campaign: { x: 452, y: 560, w: 176, h: 46, label: '▶  Campaign' },
  skirmish: { x: 652, y: 560, w: 176, h: 46, label: '⚔  Skirmish' },
  begin: { x: 540, y: 548, w: 200, h: 48, label: 'Begin battle' },
  attack: { x: 1008, y: 356, w: 116, h: 40, label: '⚔ Attack' },
  ability: { x: 1136, y: 356, w: 116, h: 40, label: '✦ Ability [Q]' },
  wait: { x: 1008, y: 404, w: 116, h: 40, label: 'Wait [E]' },
  undo: { x: 1136, y: 404, w: 116, h: 40, label: '↩ Undo move' },
  help: { x: 1008, y: 452, w: 116, h: 36, label: 'Help [H]' },
  mute: { x: 1136, y: 452, w: 116, h: 36, label: 'Sound [M]' },
  confirm: { x: 1008, y: 404, w: 116, h: 44, label: 'Confirm' },
  cancel: { x: 1136, y: 404, w: 116, h: 44, label: 'Cancel [Esc]' },
  continueBtn: { x: 540, y: 596, w: 200, h: 48, label: 'Continue' },
  retry: { x: 540, y: 548, w: 200, h: 48, label: 'Try again [R]' },
};

export function tileCenter(x, y) {
  return { x: BOARD.x + x * BOARD.tile + BOARD.tile / 2, y: BOARD.y + y * BOARD.tile + BOARD.tile / 2 };
}
export function inBoard(x, y) { return x >= 0 && y >= 0 && x < BOARD.cols && y < BOARD.rows; }
export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
