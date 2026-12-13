// Mission maps: 10 x 8 grids of terrain chars (see config.js TERRAIN).
// '.' padang, 'T' hutan (+2 def), '#' batu (halang), '~' sungai (halang),
// '=' jembatan (lewat sungai), '^' bukit (+1 dmg).
// Each mission also lists player starts and enemy spawns.
export const MISSIONS = [
  {
    name: 'Misi 1 — Gerbang Senja',
    intro: 'Bayang kecil menyerbu gerbang desa. Usir mereka sebelum senja habis.',
    map: [
      '..........',
      '..T....T..',
      '..........',
      '...##.....',
      '..........',
      '..T....T..',
      '..........',
      '..........',
    ],
    players: [
      { classKey: 'pendekar', x: 1, y: 6 },
      { classKey: 'pemanah', x: 2, y: 7 },
      { classKey: 'dukun', x: 0, y: 7 },
    ],
    enemies: [
      { classKey: 'bayangKecil', x: 7, y: 1 },
      { classKey: 'bayangKecil', x: 8, y: 2 },
      { classKey: 'bayangPemanah', x: 8, y: 1 },
    ],
  },
  {
    name: 'Misi 2 — Hutan Berbisik',
    intro: 'Bayang bersembunyi di hutan dan menembak dari balik pepohonan.',
    map: [
      '...T...T..',
      '..TT..T...',
      '...#......',
      '....~~=...',
      '....~~=...',
      '..T.......',
      '......T.T.',
      '..........',
    ],
    players: [
      { classKey: 'pendekar', x: 1, y: 7 },
      { classKey: 'pemanah', x: 2, y: 6 },
      { classKey: 'dukun', x: 0, y: 6 },
    ],
    enemies: [
      { classKey: 'bayangKecil', x: 7, y: 0 },
      { classKey: 'bayangKecil', x: 8, y: 3 },
      { classKey: 'bayangPemanah', x: 7, y: 1 },
      { classKey: 'bayangPemanah', x: 9, y: 4 },
      { classKey: 'bayangKecil', x: 6, y: 2 },
    ],
  },
  {
    name: 'Misi 3 — Puncak Bayang',
    intro: 'Bayang Raksasa menjaga puncak. Kalahkan dia dan senja kembali tenang.',
    map: [
      '...^^.....',
      '..T^^..T..',
      '....#.....',
      '...~~~~...',
      '...====...',
      '....#.....',
      '..T....T..',
      '..........',
    ],
    players: [
      { classKey: 'pendekar', x: 1, y: 7 },
      { classKey: 'pemanah', x: 2, y: 7 },
      { classKey: 'dukun', x: 0, y: 6 },
    ],
    enemies: [
      { classKey: 'bayangKecil', x: 6, y: 0 },
      { classKey: 'bayangKecil', x: 8, y: 1 },
      { classKey: 'bayangPemanah', x: 7, y: 2 },
      { classKey: 'bayangPemanah', x: 9, y: 3 },
      { classKey: 'bayangKecil', x: 5, y: 1 },
      { classKey: 'bayangKecil', x: 8, y: 5 },
      { classKey: 'bayangRaksasa', x: 7, y: 0 },
    ],
  },
];

export function terrainAt(mission, x, y) {
  return mission.map[y][x];
}

export function inBounds(x, y) {
  return x >= 0 && x < 10 && y >= 0 && y < 8;
}
