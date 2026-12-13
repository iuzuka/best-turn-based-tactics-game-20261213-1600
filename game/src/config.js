// Laskar Senja — shared constants: board size, palette, tuning.
// All numbers here are the single source of truth for the other modules.
export const COLS = 10;
export const ROWS = 8;
export const TILE = 64;

// Canvas layout (1280 x 720).
export const BOARD_X = 320;
export const BOARD_Y = 96;
export const BOARD_W = COLS * TILE; // 640
export const BOARD_H = ROWS * TILE; // 512
export const TOPBAR_H = 72;
export const SIDEBAR_W = 300;

export const PALETTE = {
  bg: '#141126',
  panel: '#1e1a38',
  panelLine: '#3a3166',
  text: '#f2ead8',
  dim: '#a89ec9',
  gold: '#f2b544',
  teal: '#39c2b0',
  tealDark: '#1d7a6e',
  crimson: '#e05252',
  crimsonDark: '#8f2a2a',
  ground: '#2c2748',
  groundAlt: '#322d52',
  forest: '#2f6b4f',
  forestDark: '#24523d',
  rock: '#4a4560',
  water: '#274b73',
  bridge: '#8a6a45',
  high: '#6b5a2e',
  move: 'rgba(57, 194, 176, 0.45)',
  attack: 'rgba(224, 82, 82, 0.5)',
  select: '#f2b544',
  banner: 'rgba(20, 17, 38, 0.88)',
};

// Terrain defence / damage modifiers.
export const TERRAIN = {
  '.': { name: 'Padang', def: 0, dmg: 0, blocks: false },
  'T': { name: 'Hutan', def: 2, dmg: 0, blocks: false },
  '#': { name: 'Batu', def: 0, dmg: 0, blocks: true },
  '~': { name: 'Sungai', def: 0, dmg: 0, blocks: true },
  '=': { name: 'Jembatan', def: 0, dmg: 0, blocks: false },
  '^': { name: 'Bukit', def: 0, dmg: 1, blocks: false },
};

// Unit class definitions: move (tiles), range (Manhattan), hp, damage, speed.
export const CLASSES = {
  pendekar: { name: 'Pendekar', glyph: '⚔', move: 3, range: 1, hp: 24, dmg: 7, speed: 5, color: '#39c2b0', desc: 'Pedang dekat, tangguh di garis depan.' },
  pemanah: { name: 'Pemanah', glyph: '➶', move: 2, range: 3, hp: 14, dmg: 5, speed: 6, color: '#7fd4ff', desc: 'Panah jauh, rapuh bila didekati.' },
  dukun: { name: 'Dukun', glyph: '✦', move: 2, range: 2, hp: 16, dmg: 4, speed: 4, color: '#c9a7ff', desc: 'Jampi menyerang atau memulihkan kawan.' },
  bayangKecil: { name: 'Bayang Kecil', glyph: '◉', move: 3, range: 1, hp: 10, dmg: 4, speed: 5, color: '#e05252', desc: 'Bayang kecil yang mengerumuni.' },
  bayangPemanah: { name: 'Bayang Pemanah', glyph: '◎', move: 2, range: 3, hp: 9, dmg: 4, speed: 6, color: '#ff9d7a', desc: 'Bayang pemanah dari kejauhan.' },
  bayangRaksasa: { name: 'Bayang Raksasa', glyph: '⬢', move: 2, range: 1, hp: 30, dmg: 8, speed: 3, color: '#ff5f6e', desc: 'Raksasa bayang, lambat tapi menghancurkan.' },
};

export const HEAL_AMOUNT = 6;
export const RELICS = [
  { id: 'tajam', name: 'Keris Tajam', desc: '+2 serangan semua laskar', apply: (u) => { u.dmg += 2; } },
  { id: 'ringan', name: 'Langkah Angin', desc: '+1 gerak semua laskar', apply: (u) => { u.move += 1; } },
  { id: 'teguh', name: 'Jantung Baja', desc: '+6 HP maks semua laskar', apply: (u) => { u.maxHp += 6; u.hp = Math.min(u.maxHp, u.hp + 6); } },
];
