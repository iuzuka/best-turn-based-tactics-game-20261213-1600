// Canvas rendering: board, sidebar (turn order + unit card + log),
// top bar, banners and full-screen overlays (title / relic / win / lose).
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, TOPBAR_H, PALETTE, TERRAIN } from './config.js';
import { terrainAt } from './terrain.js';
import { turnOrder, manhattan, aliveCount } from './units.js';
import { reachableTiles, damageOf, enemiesInRange, unitAt } from './game-rules.js';
import { selectedUnit } from './game.js';

export const END_TURN_RECT = { x: 1060, y: 16, w: 200, h: 44 };
export const START_RECT = { x: 490, y: 520, w: 300, h: 64 };
export const RESTART_RECT = { x: 490, y: 520, w: 300, h: 64 };
export const TITLE_RECT = { x: 490, y: 600, w: 300, h: 56 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function tileColor(ch, x, y) {
  if (ch === 'T') return (x + y) % 2 ? PALETTE.forest : PALETTE.forestDark;
  if (ch === '#') return PALETTE.rock;
  if (ch === '~') return PALETTE.water;
  if (ch === '=') return PALETTE.bridge;
  if (ch === '^') return PALETTE.high;
  return (x + y) % 2 ? PALETTE.ground : PALETTE.groundAlt;
}

function drawTileDecor(ctx, ch, px, py) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  if (ch === 'T') {
    ctx.beginPath(); ctx.arc(px + 20, py + 26, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 42, py + 38, 13, 0, Math.PI * 2); ctx.fill();
  } else if (ch === '#') {
    ctx.beginPath(); ctx.moveTo(px + 14, py + 44); ctx.lineTo(px + 28, py + 20); ctx.lineTo(px + 44, py + 42); ctx.closePath(); ctx.fill();
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 12, py + 24); ctx.quadraticCurveTo(px + 32, py + 16, px + 52, py + 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 12, py + 42); ctx.quadraticCurveTo(px + 32, py + 34, px + 52, py + 42); ctx.stroke();
  } else if (ch === '^') {
    ctx.beginPath(); ctx.moveTo(px + 32, py + 16); ctx.lineTo(px + 50, py + 46); ctx.lineTo(px + 14, py + 46); ctx.closePath(); ctx.fill();
  } else if (ch === '=') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px + 6, py + 18, 52, 5); ctx.fillRect(px + 6, py + 40, 52, 5);
  }
}

function drawUnit(ctx, u, px, py, isSelected, isHovered) {
  const cx = px + TILE / 2, cy = py + TILE / 2;
  // Shadow + body.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = u.color;
  ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = isSelected ? 4 : 2.5;
  ctx.strokeStyle = isSelected ? PALETTE.select : 'rgba(0,0,0,0.5)';
  ctx.stroke();
  const dimmed = u.side === 'player' && u.moved && u.acted;
  text(ctx, u.glyph, cx, cy + 1, 26, dimmed ? 'rgba(20,17,38,0.55)' : '#141126', 'center', '700');
  // HP bar.
  const w = 40;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(cx - w / 2, py + 4, w, 6);
  ctx.fillStyle = u.hp / u.maxHp > 0.5 ? '#5fd68a' : (u.hp / u.maxHp > 0.25 ? '#f2b544' : '#e05252');
  ctx.fillRect(cx - w / 2, py + 4, w * (u.hp / u.maxHp), 6);
  text(ctx, `${u.hp}/${u.maxHp}`, cx, py + 58, 11, PALETTE.text, 'center', '700');
  if (isHovered) {
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawBoard(ctx, state) {
  // Frame.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W + 16, BOARD_H + 16, 10); ctx.fill();
  const sel = selectedUnit(state);
  const moveTiles = sel && !sel.moved && state.phase === 'player' ? reachableTiles(state, sel) : [];
  const attackTiles = sel && !sel.acted && state.phase === 'player'
    ? enemiesInRange(state, sel).map((e) => ({ x: e.x, y: e.y })) : [];
  const moveSet = new Set(moveTiles.map((t) => `${t.x},${t.y}`));
  const atkSet = new Set(attackTiles.map((t) => `${t.x},${t.y}`));

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = terrainAt(state.mission, x, y);
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = tileColor(ch, x, y);
      ctx.fillRect(px, py, TILE, TILE);
      drawTileDecor(ctx, ch, px, py);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      if (moveSet.has(`${x},${y}`)) {
        ctx.fillStyle = PALETTE.move;
        ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      }
      if (atkSet.has(`${x},${y}`)) {
        ctx.fillStyle = PALETTE.attack;
        ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      }
    }
  }
  // Units.
  for (const u of state.units) {
    if (!u.alive) continue;
    const px = BOARD_X + u.x * TILE, py = BOARD_Y + u.y * TILE;
    const isSel = sel && sel.id === u.id;
    const isHov = state.hoverUnit && state.hoverUnit.id === u.id;
    drawUnit(ctx, u, px, py, isSel, isHov);
    // Damage preview over a hovered enemy in range.
    if (isHov && sel && u.side === 'enemy' && !sel.acted && manhattan(sel, u) <= sel.range) {
      const dmg = damageOf(sel, u, state);
      text(ctx, `−${dmg}`, px + TILE / 2, py - 2, 20, '#ff8a8a', 'center', '800');
    }
  }
  // Hovered tile coordinates + terrain name — parked beside the tile so it
  // never covers the unit or its damage preview.
  if (state.hover) {
    const { x, y } = state.hover;
    const ch = terrainAt(state.mission, x, y);
    const t = TERRAIN[ch];
    const lx = x <= 7 ? BOARD_X + x * TILE + TILE + 4 : BOARD_X + x * TILE - 100;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, lx, BOARD_Y + y * TILE + 2, 96, 20, 5); ctx.fill();
    text(ctx, `${t.name} ${x + 1},${y + 1}`, lx + 4, BOARD_Y + y * TILE + 13, 12, PALETTE.text, 'left', '600');
  }
}

function drawTurnOrder(ctx, state) {
  const order = turnOrder(state.units);
  text(ctx, 'URUTAN GILIRAN', 24, 96, 13, PALETTE.dim, 'left', '700');
  let y = 122;
  for (const u of order) {
    const active = state.phase === 'player' && selectedUnit(state) && selectedUnit(state).id === u.id;
    const isEnemyTurn = state.phase === 'enemy' && state.aiQueue.length > 0 && state.aiQueue[0].id === u.id;
    ctx.fillStyle = (active || isEnemyTurn) ? 'rgba(242,181,68,0.18)' : 'rgba(255,255,255,0.04)';
    rr(ctx, 16, y - 16, 272, 34, 7); ctx.fill();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(36, y + 1, 12, 0, Math.PI * 2); ctx.fill();
    text(ctx, u.glyph, 36, y + 2, 14, '#141126', 'center', '700');
    text(ctx, u.name, 56, y + 1, 14, u.alive ? PALETTE.text : '#666', 'left', '600');
    text(ctx, `${u.hp}/${u.maxHp}`, 276, y + 1, 13, PALETTE.dim, 'right', '600');
    y += 40;
  }
  return y;
}

function drawUnitCard(ctx, state, y) {
  const sel = selectedUnit(state);
  text(ctx, 'UNIT TERPILIH', 24, y + 8, 13, PALETTE.dim, 'left', '700');
  if (!sel) {
    text(ctx, 'Klik unit laskar untuk memilih.', 24, y + 36, 14, PALETTE.dim);
    return y + 60;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  rr(ctx, 16, y + 24, 272, 108, 8); ctx.fill();
  ctx.fillStyle = sel.color;
  ctx.beginPath(); ctx.arc(48, y + 56, 20, 0, Math.PI * 2); ctx.fill();
  text(ctx, sel.glyph, 48, y + 57, 22, '#141126', 'center', '700');
  text(ctx, sel.name, 78, y + 40, 16, PALETTE.text, 'left', '700');
  text(ctx, `HP ${sel.hp}/${sel.maxHp}  ·  Serang ${sel.dmg}  ·  Gerak ${sel.move}  ·  Jangkau ${sel.range}`, 78, y + 62, 12, PALETTE.dim);
  text(ctx, sel.desc, 78, y + 82, 12, PALETTE.dim);
  const flags = [];
  if (sel.moved) flags.push('sudah gerak');
  if (sel.acted) flags.push('sudah beraksi');
  text(ctx, flags.length ? flags.join(' · ') : 'Siap bergerak & beraksi.', 78, y + 102, 12, flags.length ? '#f2b544' : '#5fd68a');
  if (sel.classKey === 'dukun') text(ctx, 'Klik kawan di sebelah untuk Jampi (+6 HP).', 24, y + 122, 12, '#c9a7ff');
  return y + 150;
}

function drawLog(ctx, state, y) {
  text(ctx, 'CATATAN', 24, y + 8, 13, PALETTE.dim, 'left', '700');
  let ly = y + 30;
  for (const line of state.log.slice(-5)) {
    const shown = line.length > 40 ? line.slice(0, 39) + '…' : line;
    text(ctx, shown, 24, ly, 12, PALETTE.dim);
    ly += 18;
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, 1280, TOPBAR_H);
  ctx.fillStyle = PALETTE.panelLine;
  ctx.fillRect(0, TOPBAR_H - 2, 1280, 2);
  text(ctx, 'LASKAR SENJA', 24, 26, 26, PALETTE.gold, 'left', '800');
  text(ctx, state.mission.name, 24, 52, 14, PALETTE.dim, 'left', '600');
  text(ctx, `Turn ${state.turn}`, 560, 26, 20, PALETTE.text, 'center', '700');
  const phaseText = state.phase === 'player' ? 'Giliran Laskar' : 'Giliran Bayang…';
  text(ctx, phaseText, 560, 52, 14, state.phase === 'player' ? PALETTE.teal : PALETTE.crimson, 'center', '700');
  text(ctx, `Laskar ${aliveCount(state.units, 'player')}  ·  Bayang ${aliveCount(state.units, 'enemy')}`, 820, 26, 16, PALETTE.text, 'center', '600');
  text(ctx, 'Tujuan: kalahkan semua Bayang', 820, 52, 13, PALETTE.dim, 'center', '600');
  // End turn button.
  const b = END_TURN_RECT;
  const enabled = state.screen === 'play' && state.phase === 'player' && !state.aiBusy;
  ctx.fillStyle = enabled ? PALETTE.gold : '#555';
  rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
  text(ctx, 'AKHIRI GILIRAN', b.x + b.w / 2, b.y + b.h / 2 + 1, 15, '#141126', 'center', '800');
  text(ctx, '[Spasi]', b.x + b.w / 2, b.y + b.h + 14, 11, PALETTE.dim, 'center', '600');
}

function drawHelp(ctx) {
  text(ctx, 'Klik unit → klik petak biru untuk gerak → klik musuh merah untuk serang  ·  Tab: ganti unit  ·  H: Jampi  ·  R: ulangi misi  ·  M: bisu', 320, 640, 13, PALETTE.dim, 'left', '600');
  text(ctx, 'Hutan +2 pertahanan  ·  Bukit +1 serangan  ·  Batu & sungai menghalangi jalan', 320, 664, 13, PALETTE.dim, 'left', '600');
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { text: t, sub } = state.banner;
  ctx.fillStyle = PALETTE.banner;
  ctx.fillRect(0, 300, 1280, 110);
  text(ctx, t, 640, 332, 34, PALETTE.gold, 'center', '800');
  if (sub) text(ctx, sub, 640, 372, 16, PALETTE.text, 'center', '600');
}

function overlay(ctx, title, lines, buttons) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, title, 640, 150, 44, PALETTE.gold, 'center', '800');
  let y = 220;
  for (const line of lines) {
    text(ctx, line, 640, y, 18, PALETTE.text, 'center', '600');
    y += 30;
  }
  return y;
}

function drawStars(ctx, cx, y, n) {
  for (let i = 0; i < 3; i++) {
    text(ctx, i < n ? '★' : '☆', cx - 60 + i * 60, y, 40, i < n ? PALETTE.gold : '#555', 'center', '700');
  }
}

export function render(ctx, state) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBar(ctx, state);
  drawBoard(ctx, state);
  const y1 = drawTurnOrder(ctx, state);
  const y2 = drawUnitCard(ctx, state, y1 + 6);
  drawLog(ctx, state, y2 + 6);
  drawHelp(ctx);
  drawBanner(ctx, state);

  if (state.screen === 'title') {
    overlay(ctx, 'LASKAR SENJA', [
      'Game taktik turn-based: pimpin tiga laskar melawan Gerombolan Bayang.',
      'Gerakkan unit di grid, manfaatkan hutan dan bukit, kalahkan semua musuh.',
      'Tiga misi. Tiga warisan menanti di antara misi. Menangkan semuanya.',
    ]);
    const b = START_RECT;
    ctx.fillStyle = PALETTE.gold; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    text(ctx, 'MULAI BERMAIN', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#141126', 'center', '800');
    text(ctx, 'atau tekan Enter', 640, 610, 14, PALETTE.dim, 'center', '600');
  } else if (state.screen === 'relic') {
    // (relic screen is folded into missionWin below; kept for completeness)
  } else if (state.screen === 'missionWin') {
    const y = overlay(ctx, 'MISI SELESAI!', [
      `${state.mission.name} — semua Bayang dikalahkan.`,
      `Bintang misi: ${state.stars} dari 3  ·  Total kampanye: ${state.campaignStars}`,
      'Pilih satu warisan untuk misi berikutnya:',
    ]);
    drawStars(ctx, 640, y + 10, state.stars);
    state.relicChoices.forEach((r, i) => {
      const bx = 290 + i * 240, by = y + 60, bw = 220, bh = 110;
      ctx.fillStyle = PALETTE.panel; rr(ctx, bx, by, bw, bh, 10); ctx.fill();
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; rr(ctx, bx, by, bw, bh, 10); ctx.stroke();
      text(ctx, r.name, bx + bw / 2, by + 28, 17, PALETTE.gold, 'center', '700');
      text(ctx, r.desc, bx + bw / 2, by + 62, 13, PALETTE.text, 'center', '600');
      text(ctx, `[${i + 1}]`, bx + bw / 2, by + 92, 13, PALETTE.dim, 'center', '600');
    });
  } else if (state.screen === 'campaignWin') {
    const y = overlay(ctx, 'SENJA MENANG!', [
      'Seluruh Gerombolan Bayang telah diusir. Desa kembali tenang.',
      `Kampanye selesai dengan ${state.campaignStars} dari 9 bintang.`,
      `${state.kills} Bayang dikalahkan dalam ${state.turn} turn terakhir.`,
    ]);
    drawStars(ctx, 640, y + 10, Math.min(3, Math.ceil(state.campaignStars / 3)));
    const b = RESTART_RECT;
    ctx.fillStyle = PALETTE.gold; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    text(ctx, 'MAIN LAGI', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#141126', 'center', '800');
  } else if (state.screen === 'gameOver') {
    const y = overlay(ctx, 'LASKAR GUGUR', [
      'Seluruh laskar telah gugur. Senja menelan desa…',
      'Coba lagi — atur posisi, lindungi Pemanah, dan gunakan Jampi Dukun.',
    ]);
    const b = RESTART_RECT;
    ctx.fillStyle = PALETTE.gold; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    text(ctx, 'COBA LAGI', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#141126', 'center', '800');
    void y;
  }
}

// Hit-testing for clickable UI (used by input.js). Returns an action string
// or null. Relic buttons are computed from the missionWin layout above.
export function uiHit(state, px, py) {
  if (state.screen === 'title') {
    const b = START_RECT;
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return 'start';
    return null;
  }
  if (state.screen === 'missionWin') {
    for (let i = 0; i < state.relicChoices.length; i++) {
      const bx = 290 + i * 240, by = 370, bw = 220, bh = 110;
      if (px >= bx && px <= bx + bw && py >= by && py <= by + bh) return `relic:${state.relicChoices[i].id}`;
    }
    return null;
  }
  if (state.screen === 'campaignWin' || state.screen === 'gameOver') {
    const b = RESTART_RECT;
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return 'restart';
    return null;
  }
  if (state.screen === 'play') {
    const b = END_TURN_RECT;
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return 'endTurn';
  }
  return null;
}
