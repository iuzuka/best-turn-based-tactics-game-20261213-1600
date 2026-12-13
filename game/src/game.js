// Laskar Senja — game state machine: title, play, relic pick, win/lose.
// The main loop (main.js) calls update(dt) and render reads this state.
import { MISSIONS } from './terrain.js';
import { makeUnit, resetUnitId, turnOrder, aliveCount, manhattan } from './units.js';
import { reachableTiles, damageOf, enemiesInRange, alliesInHealRange, unitAt } from './game-rules.js';
import { RELICS, HEAL_AMOUNT } from './config.js';
import { runEnemyTurn } from './ai.js';
import { sfx } from './audio.js';

export function newGame() {
  resetUnitId();
  const state = {
    screen: 'title',
    missionIndex: 0,
    mission: MISSIONS[0],
    units: [],
    turn: 1,
    phase: 'player',
    selectedId: null,
    hover: null,
    hoverUnit: null,
    log: [],
    stars: 0,
    kills: 0,
    unitsLost: 0,
    banner: null,
    aiQueue: [],
    aiClock: 0,
    aiBusy: false,
    relicChoices: [],
    missionTurns: 0,
    campaignStars: 0,
    seed: 1,
  };
  startMission(state, 0, null);
  state.screen = 'title';
  return state;
}

export function startMission(state, index, carry) {
  const mission = MISSIONS[index];
  state.missionIndex = index;
  state.mission = mission;
  state.turn = 1;
  state.missionTurns = 0;
  state.phase = 'player';
  state.selectedId = null;
  state.aiQueue = [];
  state.aiBusy = false;
  state.banner = null;
  if (carry) {
    // Keep the squad: reset positions, restore HP, clear flags.
    state.units = carry.map((u, i) => {
      const spot = mission.players[i % mission.players.length];
      return { ...u, x: spot.x, y: spot.y, hp: u.maxHp, moved: false, acted: false, alive: true };
    });
  } else {
    state.units = mission.players.map((p) => makeUnit(p.classKey, 'player', p.x, p.y));
  }
  for (const e of mission.enemies) {
    state.units.push(makeUnit(e.classKey, 'enemy', e.x, e.y));
  }
  state.log = [`${mission.name} — ${mission.intro}`];
  state.banner = { text: mission.name, sub: mission.intro, until: 2.6 };
}

export function selectedUnit(state) {
  return state.units.find((u) => u.id === state.selectedId && u.alive) || null;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 7) state.log.shift();
}

export function selectUnit(state, unit) {
  if (!unit || unit.side !== 'player' || !unit.alive) return;
  state.selectedId = unit.id;
  sfx.select();
}

export function cycleUnit(state) {
  const players = state.units.filter((u) => u.alive && u.side === 'player');
  if (players.length === 0) return;
  const ready = players.filter((u) => !u.moved || !u.acted);
  const pool = ready.length > 0 ? ready : players;
  const cur = selectedUnit(state);
  const idx = cur ? pool.indexOf(cur) : -1;
  const next = pool[(idx + 1) % pool.length];
  state.selectedId = next.id;
  sfx.select();
}

// Click on a board tile while playing.
export function clickTile(state, x, y) {
  if (state.screen !== 'play' || state.phase !== 'player' || state.aiBusy) return;
  const unit = selectedUnit(state);
  const clicked = unitAt(state, x, y);

  // Click an enemy in attack range -> attack.
  if (clicked && clicked.side === 'enemy' && unit && !unit.acted && manhattan(unit, clicked) <= unit.range) {
    attack(state, unit, clicked);
    return;
  }
  // Click an ally in heal range with the Dukun -> heal.
  if (clicked && clicked.side === 'player' && unit && unit.classKey === 'dukun' && !unit.acted && manhattan(unit, clicked) <= 1 && clicked.hp < clicked.maxHp) {
    heal(state, unit, clicked);
    return;
  }
  // Click a player unit -> select it.
  if (clicked && clicked.side === 'player') {
    selectUnit(state, clicked);
    return;
  }
  // Click a reachable tile -> move the selected unit there.
  if (unit && !unit.moved) {
    const tiles = reachableTiles(state, unit);
    if (tiles.some((t) => t.x === x && t.y === y)) {
      unit.x = x; unit.y = y;
      unit.moved = true;
      sfx.move();
      log(state, `${unit.name} bergerak ke (${x + 1}, ${y + 1}).`);
      return;
    }
  }
  state.selectedId = null;
}

export function attack(state, unit, target) {
  const dmg = damageOf(unit, target, state);
  target.hp -= dmg;
  unit.acted = true;
  if (unit.classKey === 'pemanah') sfx.bow(); else sfx.slash();
  if (target.hp <= 0) {
    target.hp = 0; target.alive = false;
    state.kills += 1;
    log(state, `${unit.name} mengalahkan ${target.name} (−${dmg})!`);
  } else {
    log(state, `${unit.name} menyerang ${target.name} (−${dmg} HP).`);
  }
  checkEnd(state);
}

export function heal(state, unit, target) {
  const amount = Math.min(HEAL_AMOUNT, target.maxHp - target.hp);
  target.hp += amount;
  unit.acted = true;
  sfx.heal();
  log(state, `${unit.name} memulihkan ${target.name} (+${amount} HP).`);
}

export function endPlayerTurn(state) {
  if (state.screen !== 'play' || state.phase !== 'player' || state.aiBusy) return;
  state.phase = 'enemy';
  state.selectedId = null;
  state.aiQueue = turnOrder(state.units).filter((u) => u.side === 'enemy');
  state.aiBusy = true;
  state.aiClock = 0.4;
  sfx.turn();
  log(state, `— Giliran Bayang (turn ${state.turn}) —`);
}

function finishEnemyPhase(state) {
  state.aiBusy = false;
  state.phase = 'player';
  state.turn += 1;
  state.missionTurns += 1;
  for (const u of state.units) { u.moved = false; u.acted = false; }
  state.banner = { text: `Turn ${state.turn}`, sub: 'Giliran Laskar Senja', until: 1.4 };
  checkEnd(state);
}

// Enemy phase ticks from the main loop: one enemy acts every ~0.45 s.
export function update(state, dt) {
  if (state.banner) {
    state.banner.until -= dt;
    if (state.banner.until <= 0) state.banner = null;
  }
  if (state.screen === 'play' && state.aiBusy) {
    state.aiClock -= dt;
    if (state.aiClock <= 0) {
      const enemy = state.aiQueue.shift();
      if (enemy && enemy.alive) {
        const actions = runEnemyTurn(enemy, state);
        for (const a of actions) {
          if (a.type === 'attack') {
            if (a.unit.classKey === 'bayangPemanah') sfx.bow(); else sfx.slash();
            if (!a.target.alive) {
              state.unitsLost += 1;
              log(state, `${a.unit.name} mengalahkan ${a.target.name} (−${a.dmg})!`);
            } else {
              log(state, `${a.unit.name} menyerang ${a.target.name} (−${a.dmg} HP).`);
            }
          } else if (a.type === 'move') {
            sfx.move();
          }
        }
        if (checkEnd(state)) return;
      }
      state.aiClock = 0.45;
      if (state.aiQueue.length === 0) finishEnemyPhase(state);
    }
  }
}

export function checkEnd(state) {
  if (state.screen !== 'play') return false;
  const players = aliveCount(state.units, 'player');
  const enemies = aliveCount(state.units, 'enemy');
  if (enemies === 0) {
    // Stars: 3 if won within 8 turns with no losses, 2 if no losses, else 1.
    const stars = state.missionTurns <= 8 && state.unitsLost === 0 ? 3 : (state.unitsLost === 0 ? 2 : 1);
    state.stars = stars;
    state.campaignStars += stars;
    sfx.win();
    if (state.missionIndex >= MISSIONS.length - 1) {
      state.screen = 'campaignWin';
      log(state, `Kemenangan! Kampanye selesai — ${state.campaignStars} bintang.`);
    } else {
      state.screen = 'missionWin';
      state.relicChoices = RELICS;
      log(state, `${state.mission.name} selesai — ${stars} bintang!`);
    }
    return true;
  }
  if (players === 0) {
    state.screen = 'gameOver';
    sfx.lose();
    log(state, 'Seluruh laskar gugur. Senja menelan desa…');
    return true;
  }
  return false;
}

export function pickRelic(state, relicId) {
  const relic = RELICS.find((r) => r.id === relicId);
  if (!relic || state.screen !== 'missionWin') return;
  const squad = state.units.filter((u) => u.side === 'player');
  for (const u of squad) relic.apply(u);
  log(state, `Warisan dipilih: ${relic.name}.`);
  const carry = squad.map((u) => ({ ...u }));
  startMission(state, state.missionIndex + 1, carry);
  state.screen = 'play';
  state.unitsLost = 0;
}

export function restartMission(state) {
  startMission(state, state.missionIndex, null);
  state.screen = 'play';
  state.unitsLost = 0;
}

export function backToTitle(state) {
  const fresh = newGame();
  Object.assign(state, fresh);
}
