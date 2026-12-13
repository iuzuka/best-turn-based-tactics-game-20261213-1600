// Enemy AI: one enemy's turn — attack if a player unit is in range,
// otherwise step toward the nearest player unit, then attack if now in range.
// Archers prefer to keep distance: if the nearest player is adjacent, they
// step away to their firing range first.
import { manhattan } from './units.js';
import { reachableTiles, damageOf } from './game-rules.js';

// Pick the weakest player unit inside `unit`'s attack range.
function targetInRange(unit, players) {
  const inRange = players.filter((p) => p.alive && manhattan(unit, p) <= unit.range);
  if (inRange.length === 0) return null;
  return inRange.sort((a, b) => a.hp - b.hp)[0];
}

function nearestPlayer(unit, players) {
  const alive = players.filter((p) => p.alive);
  if (alive.length === 0) return null;
  return alive.sort((a, b) => manhattan(unit, a) - manhattan(unit, b))[0];
}

// Choose the reachable tile that best serves the enemy: closest to the
// target for melee, or at firing range (2-3) for archers.
function bestStep(unit, target, state) {
  const tiles = reachableTiles(state, unit);
  if (tiles.length === 0) return null;
  const isArcher = unit.range >= 3;
  let best = null;
  let bestScore = Infinity;
  for (const t of tiles) {
    const d = Math.abs(t.x - target.x) + Math.abs(t.y - target.y);
    const score = isArcher
      ? (d >= 2 && d <= unit.range ? 0 : Math.abs(d - 2) + 1)
      : d;
    if (score < bestScore) { bestScore = score; best = t; }
  }
  return best;
}

// Run one enemy's turn. Returns a list of action descriptions for the log.
export function runEnemyTurn(unit, state) {
  const actions = [];
  const players = state.units.filter((u) => u.side === 'player');
  let target = targetInRange(unit, players);
  if (!target) {
    const foe = nearestPlayer(unit, players);
    if (!foe) return actions;
    const step = bestStep(unit, foe, state);
    if (step && (step.x !== unit.x || step.y !== unit.y)) {
      unit.x = step.x; unit.y = step.y;
      actions.push({ type: 'move', unit, x: step.x, y: step.y });
    }
    target = targetInRange(unit, players);
  }
  if (target) {
    const dmg = damageOf(unit, target, state);
    target.hp -= dmg;
    if (target.hp <= 0) { target.hp = 0; target.alive = false; }
    actions.push({ type: 'attack', unit, target, dmg });
  }
  return actions;
}
