// Shared combat rules: movement reach, damage, targeting.
// Used by both the player state machine (game.js) and the enemy AI (ai.js).
import { TERRAIN } from './config.js';
import { terrainAt, inBounds } from './terrain.js';
import { manhattan } from './units.js';

export function tileBlocked(state, x, y) {
  if (!inBounds(x, y)) return true;
  const t = TERRAIN[terrainAt(state.mission, x, y)];
  if (t.blocks) return true;
  return state.units.some((u) => u.alive && u.x === x && u.y === y);
}

// BFS from the unit's tile, up to its move, never through blocked tiles.
export function reachableTiles(state, unit) {
  const seen = new Map();
  const key = (x, y) => `${x},${y}`;
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  seen.set(key(unit.x, unit.y), { x: unit.x, y: unit.y, d: 0 });
  const out = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.d > 0) out.push({ x: cur.x, y: cur.y });
    if (cur.d >= unit.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (seen.has(key(nx, ny))) continue;
      if (tileBlocked(state, nx, ny)) continue;
      seen.set(key(nx, ny), { x: nx, y: ny, d: cur.d + 1 });
      queue.push({ x: nx, y: ny, d: cur.d + 1 });
    }
  }
  return out;
}

// Damage attacker -> defender: base + high-ground bonus - forest defence.
export function damageOf(attacker, defender, state) {
  const atkTile = TERRAIN[terrainAt(state.mission, attacker.x, attacker.y)];
  const defTile = TERRAIN[terrainAt(state.mission, defender.x, defender.y)];
  return Math.max(1, attacker.dmg + atkTile.dmg - defTile.def);
}

export function enemiesInRange(state, unit) {
  return state.units.filter(
    (u) => u.alive && u.side === 'enemy' && manhattan(unit, u) <= unit.range,
  );
}

export function alliesInHealRange(state, unit) {
  return state.units.filter(
    (u) => u.alive && u.side === 'player' && u !== unit && u.hp < u.maxHp && manhattan(unit, u) <= 1,
  );
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
