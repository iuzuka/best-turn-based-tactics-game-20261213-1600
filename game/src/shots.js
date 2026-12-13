// Deterministic screenshot poses (?shot=<name>&seed=1).
// Builds a fixed, mid-game-looking state so the screenshots are real renders
// of the game's own code, and sets window.__shotReady when painted.
import { newGame, startMission } from './game.js';
import { RELICS } from './config.js';

export function applyShot(state, shot) {
  const g = newGame();
  Object.assign(state, g);
  if (shot === 'start') {
    state.screen = 'title';
  } else if (shot === 'play') {
    // Mission 1, turn 2, Pendekar selected mid-board with move tiles glowing.
    state.screen = 'play';
    state.turn = 2;
    const p = state.units.find((u) => u.classKey === 'pendekar');
    p.x = 4; p.y = 3;
    const archer = state.units.find((u) => u.classKey === 'pemanah');
    archer.x = 3; archer.y = 4;
    const dukun = state.units.find((u) => u.classKey === 'dukun');
    dukun.x = 2; dukun.y = 5;
    const e1 = state.units.find((u) => u.classKey === 'bayangKecil');
    e1.x = 6; e1.y = 2;
    state.selectedId = p.id;
    state.log = [
      'Misi 1 — Gerbang Senja',
      'Pendekar bergerak ke (5, 4).',
      'Pemanah menyerang Bayang Kecil (−5 HP).',
      '— Giliran Bayang (turn 1) —',
      'Bayang Kecil menyerang Pendekar (−4 HP).',
    ];
  } else if (shot === 'tactics') {
    // Mission 2, Pemanah selected with an enemy inside range (red tiles +
    // damage preview), Dukun adjacent to a wounded Pendekar.
    startMission(state, 1, null);
    state.screen = 'play';
    state.turn = 3;
    const p = state.units.find((u) => u.classKey === 'pendekar');
    p.x = 4; p.y = 4; p.hp = 12; p.moved = true;
    const archer = state.units.find((u) => u.classKey === 'pemanah');
    archer.x = 4; archer.y = 5;
    const dukun = state.units.find((u) => u.classKey === 'dukun');
    dukun.x = 3; dukun.y = 5;
    const foes = state.units.filter((u) => u.side === 'enemy');
    foes[0].x = 6; foes[0].y = 4;
    foes[1].x = 6; foes[1].y = 5; foes[1].hp = 4;
    state.selectedId = archer.id;
    state.hover = { x: 6, y: 4 };
    state.hoverUnit = foes[0];
    state.log = [
      'Misi 2 — Hutan Berbisik',
      'Pendekar bergerak ke (5, 5) dan menyerang (−7 HP).',
      'Bayang Pemanah membalas (−4 HP).',
      'Dukun siap menjampi kawan di sebelahnya.',
    ];
  } else if (shot === 'end') {
    // Mission 1 won: victory overlay with stars.
    state.screen = 'play';
    for (const u of state.units) {
      if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    }
    state.turn = 5;
    state.missionTurns = 4;
    state.unitsLost = 0;
    state.stars = 3;
    state.campaignStars = 3;
    state.relicChoices = RELICS;
    state.screen = 'missionWin';
    state.log = [
      'Misi 1 — Gerbang Senja',
      'Pendekar mengalahkan Bayang Kecil (−7)!',
      'Pemanah mengalahkan Bayang Pemanah (−5)!',
      'Misi 1 — Gerbang Senja selesai — 3 bintang!',
    ];
  }
  // No intro banner in a posed shot — it would cover the board.
  state.banner = null;
  // __shotReady is set by main.js after the first painted frame.
}
