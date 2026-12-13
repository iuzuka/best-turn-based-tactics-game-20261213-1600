// Unit factory + helpers. A unit is plain data; rules live in game.js / ai.js.
import { CLASSES } from './config.js';

let nextId = 1;

export function makeUnit(classKey, side, x, y) {
  const c = CLASSES[classKey];
  return {
    id: nextId++,
    classKey,
    side, // 'player' | 'enemy'
    name: c.name,
    glyph: c.glyph,
    color: c.color,
    x, y,
    hp: c.hp,
    maxHp: c.hp,
    dmg: c.dmg,
    move: c.move,
    range: c.range,
    speed: c.speed,
    desc: c.desc,
    moved: false,
    acted: false,
    alive: true,
  };
}

export function resetUnitId() { nextId = 1; }

export function isPlayer(u) { return u.side === 'player'; }
export function isEnemy(u) { return u.side === 'enemy'; }

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// Turn order: speed desc, players before enemies on ties, then id.
export function turnOrder(units) {
  return units.filter((u) => u.alive).slice().sort((a, b) => {
    if (b.speed !== a.speed) return b.speed - a.speed;
    if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
    return a.id - b.id;
  });
}

export function aliveCount(units, side) {
  return units.filter((u) => u.alive && u.side === side).length;
}
