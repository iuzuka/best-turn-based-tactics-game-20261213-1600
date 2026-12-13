// Mouse + keyboard input: converts canvas clicks into game actions.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS } from './config.js';
import { clickTile, selectUnit, cycleUnit, endPlayerTurn, pickRelic, restartMission, backToTitle } from './game.js';
import { uiHit } from './render.js';
import { unitAt } from './game-rules.js';
import { sfx, toggleMute } from './audio.js';

function canvasPos(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (canvas.width / r.width),
    y: (e.clientY - r.top) * (canvas.height / r.height),
  };
}

export function bindInput(canvas, state) {
  canvas.addEventListener('click', (e) => {
    const p = canvasPos(canvas, e);
    const hit = uiHit(state, p.x, p.y);
    if (hit === 'start') {
      state.screen = 'play';
      sfx.click();
      return;
    }
    if (hit === 'endTurn') { endPlayerTurn(state); return; }
    if (hit === 'restart') { backToTitle(state); return; }
    if (hit && hit.startsWith('relic:')) { pickRelic(state, hit.slice(6)); return; }
    // Board clicks.
    if (state.screen === 'play' && p.x >= BOARD_X && p.x < BOARD_X + COLS * TILE
      && p.y >= BOARD_Y && p.y < BOARD_Y + ROWS * TILE) {
      const tx = Math.floor((p.x - BOARD_X) / TILE);
      const ty = Math.floor((p.y - BOARD_Y) / TILE);
      clickTile(state, tx, ty);
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(canvas, e);
    if (state.screen === 'play' && p.x >= BOARD_X && p.x < BOARD_X + COLS * TILE
      && p.y >= BOARD_Y && p.y < BOARD_Y + ROWS * TILE) {
      const tx = Math.floor((p.x - BOARD_X) / TILE);
      const ty = Math.floor((p.y - BOARD_Y) / TILE);
      state.hover = { x: tx, y: ty };
      state.hoverUnit = unitAt(state, tx, ty);
    } else {
      state.hover = null;
      state.hoverUnit = null;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
      state.screen = 'play'; sfx.click(); return;
    }
    if (state.screen === 'play') {
      if (k === ' ') { e.preventDefault(); endPlayerTurn(state); }
      else if (k === 'tab') { e.preventDefault(); cycleUnit(state); }
      else if (k === 'r') { restartMission(state); }
      else if (k === 'm') { toggleMute(); }
      else if (k === 'escape') { state.selectedId = null; }
      else if (k === '1' || k === '2' || k === '3') {
        const players = state.units.filter((u) => u.alive && u.side === 'player');
        const u = players[Number(k) - 1];
        if (u) selectUnit(state, u);
      }
    } else if (state.screen === 'missionWin' && (k === '1' || k === '2' || k === '3')) {
      const r = state.relicChoices[Number(k) - 1];
      if (r) pickRelic(state, r.id);
    } else if ((state.screen === 'campaignWin' || state.screen === 'gameOver') && k === 'enter') {
      backToTitle(state);
    }
  });
}
