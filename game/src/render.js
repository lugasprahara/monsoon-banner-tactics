// Monsoon Banner — all drawing. Layered seascape behind a raised board,
// vector units with distinct silhouettes per class, gold-trimmed panels.
// Pure canvas 2D, system fonts, no images.

import { BOARD, BUTTONS, PALETTE, PANEL, TERRAIN, VIEW, tileCenter } from './config.js';
import { tileHash } from './random.js';
import { upgradeCardRect } from './input.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Palatino Linotype", "Times New Roman", serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(242,193,78,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 10);
  ctx.strokeStyle = 'rgba(255,243,214,0.14)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = PALETTE.cream, align = 'left', weight = 600, font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH = size * 1.35, weight = 500) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, cy, size, color, 'left', weight);
      line = word; cy += lineH;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, color, 'left', weight);
  return cy + lineH;
}

// ---------- backdrop: sea, islands, volcano, clouds, rain ----------
function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#0a4a5e'); sky.addColorStop(0.45, '#073b4c'); sky.addColorStop(1, '#04222e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Distant islands + volcano silhouette.
  ctx.fillStyle = 'rgba(10,80,92,0.85)';
  island(ctx, 90, 118, 240, 46); island(ctx, 1010, 108, 300, 54); island(ctx, 560, 96, 200, 34);
  ctx.fillStyle = 'rgba(16,58,66,0.9)';
  ctx.beginPath();
  ctx.moveTo(1064, 118); ctx.lineTo(1136, 30); ctx.lineTo(1160, 30); ctx.lineTo(1240, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,157,92,0.85)';
  ctx.beginPath(); ctx.ellipse(1148, 32, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Ash plume drifting from the crater.
  for (let i = 0; i < 6; i++) {
    const px = 1148 - i * 26 - ((t * 12) % 26), py = 24 - i * 3;
    ctx.fillStyle = `rgba(180,170,165,${0.20 - i * 0.025})`;
    ctx.beginPath(); ctx.ellipse(px, py, 22 + i * 9, 7 + i * 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Moon behind cloud.
  const moon = ctx.createRadialGradient(150, 58, 4, 150, 58, 60);
  moon.addColorStop(0, 'rgba(255,243,214,0.95)'); moon.addColorStop(0.35, 'rgba(255,243,214,0.35)'); moon.addColorStop(1, 'rgba(255,243,214,0)');
  ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(150, 58, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(150, 58, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,74,94,0.55)'; ctx.beginPath(); ctx.arc(162, 52, 18, 0, Math.PI * 2); ctx.fill();

  // Sea shimmer at the bottom + drifting cloud bands.
  ctx.strokeStyle = 'rgba(159,216,210,0.20)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 648 + i * 8, off = Math.sin(t * 0.7 + i) * 26;
    ctx.beginPath();
    for (let x = -20; x <= VIEW.w + 20; x += 46) ctx.lineTo(x, y + Math.sin((x + off) * 0.02 + i) * 2.4);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,238,236,0.10)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + t * (9 + i * 3)) % (VIEW.w + 360)) - 180;
    ctx.beginPath(); ctx.ellipse(cx, 40 + i * 22, 150, 17, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function island(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w / 4, y - h, x, y - h * 0.82);
  ctx.quadraticCurveTo(x + w / 4, y - h * 1.05, x + w / 2, y);
  ctx.closePath(); ctx.fill();
  // Palm silhouettes.
  ctx.strokeStyle = 'rgba(8,60,66,0.9)'; ctx.lineWidth = 3;
  for (const px of [x - w / 5, x + w / 6]) {
    ctx.beginPath(); ctx.moveTo(px, y - h * 0.7); ctx.quadraticCurveTo(px + 4, y - h * 0.95, px + 9, y - h * 1.12); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -0.4 - i * 0.55;
      ctx.beginPath(); ctx.moveTo(px + 9, y - h * 1.12);
      ctx.quadraticCurveTo(px + 9 + Math.cos(a) * 16, y - h * 1.12 + Math.sin(a) * 12 - 5, px + 9 + Math.cos(a) * 26, y - h * 1.12 + Math.sin(a) * 16 + 6);
      ctx.stroke();
    }
  }
}

function drawRain(ctx, t, strength = 1) {
  ctx.save();
  ctx.strokeStyle = `rgba(190,228,230,${0.20 * strength})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  const count = Math.floor(110 * strength);
  for (let i = 0; i < count; i++) {
    const seed = tileHash(i, 77, 3);
    const x = ((seed * 1400 + t * 260) % (VIEW.w + 120)) - 60;
    const y = ((tileHash(i, 31, 9) * 760 + t * 620) % (VIEW.h + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------- board & terrain ----------
function drawBoard(ctx, game, t) {
  const { x: bx, y: by, tile, cols, rows } = BOARD;
  // Board plinth.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  roundRect(ctx, bx - 10, by - 10, cols * tile + 20, rows * tile + 20, 16);
  ctx.fillStyle = '#08303e'; ctx.fill();
  ctx.restore();
  roundRect(ctx, bx - 10, by - 10, cols * tile + 20, rows * tile + 20, 16);
  ctx.strokeStyle = 'rgba(242,193,78,0.8)'; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) drawTile(ctx, game, x, y, t);
  drawHighlights(ctx, game, t);
}

function drawTile(ctx, game, x, y, t) {
  const glyph = game.map[y][x];
  const terrain = TERRAIN[glyph];
  const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile, s = BOARD.tile;
  const checker = (x + y) % 2 === 0;
  ctx.fillStyle = terrain.color;
  ctx.fillRect(px, py, s, s);
  ctx.fillStyle = checker ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
  ctx.fillRect(px, py, s, s);
  ctx.strokeStyle = 'rgba(4,34,46,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
  const h1 = tileHash(x, y, 1), h2 = tileHash(x, y, 2), h3 = tileHash(x, y, 3);

  if (glyph === '~') {
    const grad = ctx.createLinearGradient(px, py, px, py + s);
    grad.addColorStop(0, '#12809f'); grad.addColorStop(1, '#0a5a76');
    ctx.fillStyle = grad; ctx.fillRect(px, py, s, s);
    ctx.strokeStyle = 'rgba(201,242,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18, off = Math.sin(t * 2 + x * 1.3 + y + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(px + 8 + off, wy);
      ctx.quadraticCurveTo(px + s / 2 + off, wy - 5, px + s - 8 + off, wy);
      ctx.stroke();
    }
  } else if (glyph === 'T') {
    // Flooded terrace steps catching the sky.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(159,216,210,0.5)' : 'rgba(255,243,214,0.16)';
      ctx.fillRect(px + 3, py + 8 + i * 18, s - 6, 9);
      ctx.fillStyle = 'rgba(46,110,52,0.8)';
      ctx.fillRect(px + 3, py + 17 + i * 18, s - 6, 3);
    }
    ctx.strokeStyle = 'rgba(220,255,190,0.8)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++) {
      const gx = px + 7 + tileHash(x, y, 10 + i) * (s - 14);
      ctx.beginPath(); ctx.moveTo(gx, py + s - 6); ctx.lineTo(gx + 2, py + s - 15); ctx.stroke();
    }
  } else if (glyph === 'F') {
    for (let i = 0; i < 6; i++) {
      const gx = px + 7 + tileHash(x, y, 20 + i) * (s - 14);
      const top = py + 6 + tileHash(x, y, 30 + i) * 12;
      ctx.strokeStyle = i % 2 ? '#3fae6a' : '#57c47e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(gx, py + s - 4); ctx.lineTo(gx + (h1 - 0.5) * 6, top); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,70,40,0.7)'; ctx.lineWidth = 1.4;
      for (let j = 1; j < 4; j++) {
        const ny = py + s - 4 - j * 13;
        ctx.beginPath(); ctx.moveTo(gx - 3, ny); ctx.lineTo(gx + 3, ny); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(120,220,150,0.85)';
      ctx.beginPath(); ctx.ellipse(gx + 6, top + 3, 8, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (glyph === 'H') {
    ctx.fillStyle = 'rgba(143,119,67,0.9)';
    ctx.beginPath(); ctx.moveTo(px + 4, py + s - 6); ctx.lineTo(px + s / 2, py + 9); ctx.lineTo(px + s - 4, py + s - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,0.5)';
    ctx.beginPath(); ctx.moveTo(px + s / 2 - 9, py + 20); ctx.lineTo(px + s / 2, py + 9); ctx.lineTo(px + s / 2 + 9, py + 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px + 14, py + s - 16); ctx.lineTo(px + s - 16, py + s - 16); ctx.stroke();
  } else if (glyph === 'R') {
    ctx.fillStyle = '#7d7668';
    ctx.fillRect(px + 8, py + 16, 9, s - 22); ctx.fillRect(px + s - 17, py + 12, 9, s - 18);
    ctx.fillRect(px + 6, py + 10, s - 12, 8);
    ctx.fillStyle = 'rgba(46,125,79,0.85)';
    ctx.beginPath(); ctx.ellipse(px + 14, py + 14, 10, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + s - 13, py + s - 12, 9, 4.6, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.beginPath(); ctx.arc(px + s / 2, py + 14, 3.2, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'V') {
    // Stilt house with a thatch roof.
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(px + 13, py + 30, 5, 22); ctx.fillRect(px + s - 18, py + 30, 5, 22);
    ctx.fillStyle = '#d9a45c'; ctx.fillRect(px + 10, py + 24, s - 20, 20);
    ctx.fillStyle = '#7c4a24';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 26); ctx.lineTo(px + s / 2, py + 6); ctx.lineTo(px + s - 4, py + 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,227,163,0.55)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + 12 + i * 10, py + 24); ctx.lineTo(px + s / 2, py + 9); ctx.stroke(); }
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(px + s / 2 - 5, py + 31, 10, 9);
    ctx.strokeStyle = 'rgba(90,55,25,0.8)'; ctx.strokeRect(px + s / 2 - 5, py + 31, 10, 9);
  } else if (glyph === '=') {
    ctx.fillStyle = '#0e6e8c'; ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#b07c44'; ctx.fillRect(px, py + 12, s, s - 24);
    ctx.strokeStyle = 'rgba(90,55,25,0.85)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + 6 + i * 13, py + 12); ctx.lineTo(px + 6 + i * 13, py + s - 12); ctx.stroke(); }
    ctx.fillStyle = '#7c5228'; ctx.fillRect(px, py + 8, s, 5); ctx.fillRect(px, py + s - 13, s, 5);
  } else if (glyph === 'A') {
    ctx.fillStyle = 'rgba(40,34,32,0.5)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 10 + tileHash(x, y, 40 + i) * (s - 20), py + 10 + tileHash(x, y, 50 + i) * (s - 20), 7 + h2 * 6, 4, h3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,120,70,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + 10 + h1 * 16, py + s - 12);
    ctx.lineTo(px + s / 2, py + s / 2 + (h2 - 0.5) * 10);
    ctx.lineTo(px + s - 12 - h3 * 10, py + 14);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(220,255,190,0.55)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const gx = px + 6 + tileHash(x, y, 60 + i) * (s - 12);
      const gy = py + 14 + tileHash(x, y, 70 + i) * (s - 22);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 7, gx + 5, gy - 9); ctx.stroke();
    }
    if (h1 > 0.72) {
      ctx.fillStyle = '#ffe3a3';
      ctx.beginPath(); ctx.arc(px + 14 + h2 * 34, py + 14 + h3 * 34, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHighlights(ctx, game, t) {
  if (game.mode !== 'play' && game.mode !== 'title') return;
  const s = BOARD.tile;
  const pulse = 0.75 + Math.sin(t * 5) * 0.25;
  if (game.mode === 'play' && game.phase === 'move') {
    for (const [key] of game.reachable) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = PALETTE.moveBlue;
      roundRect(ctx, BOARD.x + x * s + 3, BOARD.y + y * s + 3, s - 6, s - 6, 8); ctx.fill();
      ctx.strokeStyle = `rgba(160,215,255,${0.65 * pulse})`; ctx.lineWidth = 1.6; ctx.stroke();
    }
    // Path preview to the hovered / cursor tile.
    const target = game.hover || game.cursor;
    const cell = target && game.reachable.get(`${target.x},${target.y}`);
    if (cell && cell.path.length > 1) drawPath(ctx, cell.path, t);
  }
  if (game.mode === 'play' && ['target', 'action', 'ability', 'forecast'].includes(game.phase)) {
    for (const key of game.attackTiles) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = game.phase === 'ability' ? 'rgba(242,193,78,0.34)' : PALETTE.attackRed;
      roundRect(ctx, BOARD.x + x * s + 3, BOARD.y + y * s + 3, s - 6, s - 6, 8); ctx.fill();
    }
  }
  if (game.mode === 'play' && game.phase === 'ability' && game.abilityAim && game.active?.ability?.aoe) {
    for (const tile of game.aoeTiles(game.abilityAim, game.active.ability.aoe)) {
      ctx.fillStyle = 'rgba(255,120,70,0.55)';
      roundRect(ctx, BOARD.x + tile.x * s + 2, BOARD.y + tile.y * s + 2, s - 4, s - 4, 8); ctx.fill();
      ctx.strokeStyle = '#ffe3a3'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  if (game.mode === 'play' && game.forecast) {
    const defender = game.unitById(game.forecast.defenderId);
    if (defender) {
      ctx.strokeStyle = '#ef6351'; ctx.lineWidth = 3;
      roundRect(ctx, BOARD.x + defender.x * s + 2, BOARD.y + defender.y * s + 2, s - 4, s - 4, 9); ctx.stroke();
    }
  }
  // Cursor frame.
  if (game.mode === 'play') {
    const c = game.hover || game.cursor;
    if (c) {
      ctx.strokeStyle = PALETTE.cursor; ctx.lineWidth = 2.6;
      const px = BOARD.x + c.x * s, py = BOARD.y + c.y * s, len = 15;
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + s, py, -1, 1], [px, py + s, 1, -1], [px + s, py + s, -1, -1]]) {
        ctx.moveTo(cx + dx * 3, cy + dy * len); ctx.lineTo(cx + dx * 3, cy + dy * 3); ctx.lineTo(cx + dx * len, cy + dy * 3);
      }
      ctx.stroke();
    }
  }
}

function drawPath(ctx, path, t) {
  ctx.save();
  ctx.strokeStyle = '#ffe3a3'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.setLineDash([2, 9]); ctx.lineDashOffset = -t * 26;
  ctx.beginPath();
  path.forEach((p, i) => {
    const c = tileCenter(p.x, p.y);
    if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const last = tileCenter(path[path.length - 1].x, path[path.length - 1].y);
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath(); ctx.arc(last.x, last.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- units: one silhouette per class ----------
export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, t = 0) {
  const base = unit.base;
  const f = unit.facing || 1;
  const bob = Math.sin(t * 2.6 + unit.bobSeed) * 1.6 * scale;
  const lunge = (unit.lunge || 0) * 11 * scale * f;
  ctx.save();
  ctx.translate(cx + lunge, cy + bob);
  ctx.scale(scale * f, scale);
  if (unit.flash > 0) ctx.globalAlpha = 0.55 + unit.flash * 0.45;

  // Legs / skirt.
  ctx.fillStyle = shade(base.color, -34);
  ctx.beginPath();
  ctx.moveTo(-9, 6); ctx.lineTo(9, 6); ctx.lineTo(12, 24); ctx.lineTo(3, 24); ctx.lineTo(0, 13); ctx.lineTo(-3, 24); ctx.lineTo(-12, 24);
  ctx.closePath(); ctx.fill();
  // Torso tunic with a sash.
  ctx.fillStyle = base.color;
  ctx.beginPath();
  ctx.moveTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(12, 8); ctx.lineTo(-12, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = base.trim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(11, 4); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-10, -14, 5, 22);
  // Arms.
  ctx.strokeStyle = base.skin; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(-15, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -11); ctx.lineTo(16, -3); ctx.stroke();
  // Head.
  ctx.fillStyle = base.skin;
  ctx.beginPath(); ctx.arc(0, -22, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath(); ctx.arc(3.4, -22.5, 1.35, 0, Math.PI * 2); ctx.fill();

  drawClassGear(ctx, unit, base, t);
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

function drawClassGear(ctx, unit, base, t) {
  const key = unit.classKey;
  if (key === 'spear' || key === 'raider') {
    // Conical hat + long spear / torch-spear.
    ctx.fillStyle = key === 'spear' ? '#e3c878' : '#4a3436';
    ctx.beginPath(); ctx.moveTo(-14, -27); ctx.lineTo(0, -38); ctx.lineTo(14, -27); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c5228'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(15, 16); ctx.lineTo(22, -34); ctx.stroke();
    ctx.fillStyle = key === 'spear' ? '#dfe9ec' : '#ff9d5c';
    ctx.beginPath(); ctx.moveTo(22, -44); ctx.lineTo(26, -32); ctx.lineTo(18, -32); ctx.closePath(); ctx.fill();
    if (key === 'raider') { // torch flame
      ctx.fillStyle = 'rgba(255,157,92,0.9)';
      ctx.beginPath(); ctx.ellipse(22, -40, 4.6, 8 + Math.sin(t * 9 + unit.bobSeed) * 1.6, 0.25, 0, Math.PI * 2); ctx.fill();
    }
    if (key === 'spear') { // round shield
      ctx.fillStyle = '#0b5a6b';
      ctx.beginPath(); ctx.arc(-15, -2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(-15, -2, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (key === 'archer' || key === 'cinder') {
    // Hood + tall bow; archer carries a kite on her back.
    ctx.fillStyle = shade(base.color, -22);
    ctx.beginPath(); ctx.arc(-1, -24, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(8, -15); ctx.lineTo(-11, -15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4423'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(13, -8, 21, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 1.2;
    const bx = 13 + Math.cos(1.25) * 21, by = 21 * Math.sin(1.25);
    ctx.beginPath(); ctx.moveTo(bx, -8 - by); ctx.lineTo(bx - 5, -8); ctx.lineTo(bx, -8 + by); ctx.stroke();
    if (key === 'archer') {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.moveTo(-13, -34); ctx.lineTo(-4, -24); ctx.lineTo(-13, -13); ctx.lineTo(-21, -24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ef6351'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,243,214,0.8)';
      ctx.beginPath(); ctx.moveTo(-13, -13); ctx.quadraticCurveTo(-19, -4, -14, 3); ctx.stroke();
    } else {
      ctx.fillStyle = '#ff9d5c';
      ctx.beginPath(); ctx.arc(bx - 5, -8, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (key === 'tide') {
    // Shell circlet + wave staff with a glowing pearl.
    ctx.strokeStyle = '#c9f2ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -25, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(0, -33, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a7d9e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(16, 18); ctx.quadraticCurveTo(20, -8, 15, -30); ctx.stroke();
    const glow = ctx.createRadialGradient(15, -34, 1, 15, -34, 15);
    glow.addColorStop(0, 'rgba(160,240,255,0.95)'); glow.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(15, -34, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dff7ff'; ctx.beginPath(); ctx.arc(15, -34, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(159,216,210,0.9)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(-13, 0, 7, 0.4, 2.6); ctx.stroke();
  } else if (key === 'ember' || key === 'brute') {
    // Broad shoulders, apron / spiked pauldrons, hammer or maul.
    ctx.fillStyle = shade(base.color, -16);
    ctx.beginPath(); ctx.arc(-12, -13, key === 'brute' ? 9 : 7.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -13, key === 'brute' ? 9 : 7.4, 0, Math.PI * 2); ctx.fill();
    if (key === 'brute') {
      ctx.fillStyle = '#d8d2c8';
      for (const sx of [-17, -11, 11, 17]) {
        ctx.beginPath(); ctx.moveTo(sx - 3, -18); ctx.lineTo(sx, -29); ctx.lineTo(sx + 3, -18); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#3a2a28'; ctx.fillRect(-9, -31, 18, 6); // ash helm band
    } else {
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(-8, -8, 16, 17); // leather apron
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(-8, -8, 16, 3);
      ctx.fillStyle = '#5b3a1e'; ctx.beginPath(); ctx.arc(0, -30, 8, Math.PI, Math.PI * 2); ctx.fill(); // headwrap
    }
    ctx.strokeStyle = '#6d4423'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(15, 14); ctx.lineTo(21, -16); ctx.stroke();
    ctx.fillStyle = key === 'ember' ? '#4c4c52' : '#5e2434';
    ctx.save(); ctx.translate(22, -20); ctx.rotate(0.35);
    ctx.fillRect(-9, -6, 18, 11);
    ctx.fillStyle = 'rgba(255,157,92,0.9)'; ctx.fillRect(-9, -6, 18, 3);
    ctx.restore();
  } else if (key === 'banner') {
    // The gold banner itself, rippling.
    ctx.strokeStyle = '#7c5228'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-14, 20); ctx.lineTo(-14, -46); ctx.stroke();
    const wave = Math.sin(t * 4.2 + unit.bobSeed) * 3;
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(-14, -46);
    ctx.quadraticCurveTo(2, -50 + wave, 17, -43 + wave);
    ctx.quadraticCurveTo(3, -38 + wave, -14, -33);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b5a6b';
    ctx.beginPath(); ctx.arc(0, -41 + wave * 0.6, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef6351'; // headscarf knot
    ctx.beginPath(); ctx.arc(0, -29, 8.4, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 3; // short blade
    ctx.beginPath(); ctx.moveTo(16, -3); ctx.lineTo(25, -13); ctx.stroke();
  } else if (key === 'captain') {
    // Horned ash helm, ember cape, glaive.
    ctx.fillStyle = 'rgba(94,36,52,0.92)';
    ctx.beginPath(); ctx.moveTo(-11, -14); ctx.quadraticCurveTo(-24, 6, -18, 26); ctx.lineTo(-6, 26); ctx.lineTo(-6, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e2a33';
    ctx.beginPath(); ctx.arc(0, -25, 9.6, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(9, -17); ctx.lineTo(-9, -17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8ddc8';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 8, -31); ctx.quadraticCurveTo(dir * 19, -38, dir * 21, -47);
      ctx.quadraticCurveTo(dir * 13, -38, dir * 5, -35); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ff9d5c'; ctx.beginPath(); ctx.arc(0, -33, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a28'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(23, -30); ctx.stroke();
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath(); ctx.moveTo(23, -46); ctx.quadraticCurveTo(31, -34, 24, -27); ctx.quadraticCurveTo(19, -36, 23, -46); ctx.fill();
  }
}

function drawUnits(ctx, game, t) {
  const sorted = [...game.units].sort((a, b) => a.animY - b.animY);
  for (const unit of sorted) {
    if (!unit.alive && unit.deathT >= 1) continue;
    const c = tileCenter(unit.animX, unit.animY);
    const alpha = unit.alive ? 1 : 1 - unit.deathT;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Shadow + team ring.
    ctx.fillStyle = 'rgba(3,26,34,0.38)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 25, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
    const isActive = game.active && game.active.id === unit.id && game.mode === 'play';
    ctx.strokeStyle = unit.side === 'player' ? '#f2c14e' : '#ef6351';
    ctx.lineWidth = isActive ? 3.4 : 2.2;
    if (isActive) ctx.setLineDash([7, 5]), ctx.lineDashOffset = -t * 22;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 25, 23, 8.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const sink = unit.alive ? 0 : unit.deathT * 14;
    drawUnitFigure(ctx, unit, c.x, c.y - 2 + sink, unit.classKey === 'brute' || unit.classKey === 'captain' ? 1.12 : 1, t);
    if (unit.flash > 0.35) {
      ctx.globalAlpha = (unit.flash - 0.35) * 0.8;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 8, 17, 27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = alpha;
    }
    if (unit.alive) drawUnitHp(ctx, unit, c);
    if (unit.buffRounds > 0 && unit.alive) {
      text(ctx, '▲', c.x + 20, c.y - 34, 13, '#f2c14e', 'center', 800);
    }
    ctx.restore();
  }
}

function drawUnitHp(ctx, unit, c) {
  const w = 42, x = c.x - w / 2, y = c.y - 52;
  ctx.fillStyle = 'rgba(4,34,46,0.78)';
  roundRect(ctx, x - 2, y - 2, w + 4, 10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, 6, 3); ctx.fill();
  const frac = unit.hpFrac;
  ctx.fillStyle = frac > 0.5 ? '#5ee6a0' : frac > 0.25 ? '#f2c14e' : '#ef6351';
  if (frac > 0) { roundRect(ctx, x, y, Math.max(5, w * frac), 6, 3); ctx.fill(); }
  // HP pips under the bar for quick counting.
  ctx.fillStyle = 'rgba(255,243,214,0.85)';
  const pips = Math.ceil(unit.hp / 10);
  for (let i = 0; i < pips; i++) { ctx.beginPath(); ctx.arc(c.x - (pips - 1) * 4 + i * 8, y + 13, 2.1, 0, Math.PI * 2); ctx.fill(); }
}

function drawEffects(ctx, game, t) {
  for (const e of game.effects) {
    const frac = e.t / e.dur;
    if (e.type === 'float') {
      const c = tileCenter(e.x, e.y);
      ctx.save();
      ctx.globalAlpha = 1 - frac * frac;
      ctx.font = `800 ${e.text.length > 3 ? 19 : 24}px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,34,46,0.85)';
      const y = c.y - 58 - frac * 34;
      ctx.strokeText(e.text, c.x, y);
      ctx.fillStyle = e.color; ctx.fillText(e.text, c.x, y);
      ctx.restore();
    } else if (e.type === 'spark') {
      const c = tileCenter(e.x, e.y);
      ctx.save();
      ctx.globalAlpha = 1 - frac;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(c.x + e.vx * e.t * 46, c.y - 12 + e.vy * e.t * 46 + frac * frac * 26, 3.2 * (1 - frac) + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === 'projectile') {
      const a = tileCenter(e.x, e.y), b = tileCenter(e.tx, e.ty);
      const x = a.x + (b.x - a.x) * frac;
      const y = a.y - 26 + (b.y - a.y) * frac - Math.sin(frac * Math.PI) * 42;
      ctx.save();
      ctx.strokeStyle = e.color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - (b.x - a.x) * 0.05, y + 7); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// ---------- HUD ----------
function drawInitiative(ctx, game, t) {
  panel(ctx, 16, 14, VIEW.w - 32, 104);
  text(ctx, 'MONSOON BANNER', 36, 42, 25, PALETTE.gold, 'left', 800, TITLE_FONT);
  text(ctx, game.mission.short, 36, 72, 15, PALETTE.muted, 'left', 600);
  text(ctx, `Round ${game.round}`, 36, 96, 14, PALETTE.cream, 'left', 700);

  // Turn-order portrait chips.
  const order = game.queue.map((id) => game.unitById(id)).filter((u) => u && u.alive);
  const chipW = 62, gap = 8;
  const totalW = order.length * (chipW + gap) - gap;
  let x = Math.max(300, (VIEW.w - totalW) / 2 + 60);
  text(ctx, 'TURN ORDER', x, 30, 11, PALETTE.muted, 'left', 800);
  order.forEach((unit, i) => {
    const isActive = game.active && unit.id === game.active.id;
    const y = 42 + (isActive ? Math.sin(t * 5) * 2 : 0);
    ctx.save();
    if (isActive) { ctx.shadowColor = 'rgba(242,193,78,0.8)'; ctx.shadowBlur = 16; }
    roundRect(ctx, x, y, chipW, 64, 10);
    ctx.fillStyle = unit.side === 'player' ? 'rgba(18,110,110,0.95)' : 'rgba(110,44,44,0.95)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = isActive ? PALETTE.gold : 'rgba(255,243,214,0.25)';
    ctx.lineWidth = isActive ? 3 : 1.2; ctx.stroke();
    ctx.beginPath(); roundRect(ctx, x, y, chipW, 64, 10); ctx.clip();
    drawUnitFigure(ctx, unit, x + chipW / 2, y + 34, 0.62, t);
    ctx.restore();
    text(ctx, unit.name, x + chipW / 2, y + 57, 10.5, PALETTE.cream, 'center', 700);
    // Mini HP strip.
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 6, y + 62 - 14, chipW - 12, 3.4);
    ctx.fillStyle = unit.hpFrac > 0.35 ? '#5ee6a0' : '#ef6351';
    ctx.fillRect(x + 6, y + 48, (chipW - 12) * unit.hpFrac, 3.4);
    if (i < order.length - 1) text(ctx, '›', x + chipW + gap / 2, y + 32, 17, PALETTE.muted, 'center', 800);
    x += chipW + gap;
  });
}

function statRow(ctx, label, value, x, y, w) {
  text(ctx, label, x, y, 13, PALETTE.muted, 'left', 600);
  text(ctx, String(value), x + w, y, 14, PALETTE.cream, 'right', 800);
}

function drawUnitCard(ctx, game, unit, t) {
  const x = PANEL.leftX, y = PANEL.topY, w = PANEL.leftW, h = 496;
  panel(ctx, x, y, w, h);
  if (!unit) { text(ctx, 'No unit', x + w / 2, y + 60, 16, PALETTE.muted, 'center'); return; }
  const isActive = game.active && game.active.id === unit.id;
  text(ctx, isActive ? '★ ACTING' : unit.side === 'player' ? 'BANNER COMPANY' : 'ASH RAIDERS',
    x + w / 2, y + 24, 11.5, isActive ? PALETTE.gold : PALETTE.muted, 'center', 800);
  // Portrait medallion.
  const cx = x + w / 2, cy = y + 102;
  const grad = ctx.createRadialGradient(cx, cy - 18, 8, cx, cy, 66);
  grad.addColorStop(0, unit.side === 'player' ? '#177e8c' : '#7c3a3a');
  grad.addColorStop(1, '#062a36');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.clip();
  drawUnitFigure(ctx, unit, cx, cy + 26, 1.5, t);
  ctx.restore();

  text(ctx, unit.name, cx, y + 188, 24, PALETTE.cream, 'center', 800, TITLE_FONT);
  text(ctx, unit.title, cx, y + 212, 14.5, PALETTE.goldSoft, 'center', 700);
  // HP bar.
  const bw = w - 36;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(ctx, x + 18, y + 228, bw, 16, 8); ctx.fill();
  ctx.fillStyle = unit.hpFrac > 0.5 ? '#5ee6a0' : unit.hpFrac > 0.25 ? '#f2c14e' : '#ef6351';
  if (unit.hpFrac > 0) { roundRect(ctx, x + 18, y + 228, Math.max(10, bw * unit.hpFrac), 16, 8); ctx.fill(); }
  text(ctx, `HP ${unit.hp} / ${unit.maxHp}`, cx, y + 236, 12.5, '#06222e', 'center', 800);

  const terrain = game.terrainAt(unit.x, unit.y);
  let sy = y + 268;
  const rows = [
    ['Attack', unit.effAtk + (unit.buffAtk ? ` (+${unit.buffAtk})` : '')],
    ['Defence', unit.effDef + (unit.buffDef ? ` (+${unit.buffDef})` : '')],
    ['Move', unit.move],
    ['Range', unit.rangeMin === unit.rangeMax ? unit.rangeMax : `${unit.rangeMin}–${unit.rangeMax}`],
    ['Speed', unit.speed],
    ['Ground', terrain.name],
    ['Bonus', `DEF +${terrain.def} · EVA ${terrain.evade}%`],
  ];
  for (const [label, value] of rows) { statRow(ctx, label, value, x + 20, sy, w - 40); sy += 24; }

  if (unit.ability) {
    const ready = unit.cooldown <= 0;
    roundRect(ctx, x + 14, sy + 2, w - 28, 62, 10);
    ctx.fillStyle = ready ? 'rgba(242,193,78,0.16)' : 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = ready ? 'rgba(242,193,78,0.7)' : 'rgba(255,243,214,0.2)'; ctx.stroke();
    text(ctx, `✦ ${unit.ability.name}`, x + 24, sy + 20, 13.5, ready ? PALETTE.gold : PALETTE.muted, 'left', 800);
    text(ctx, ready ? 'READY [Q]' : `recharges ${unit.cooldown} round(s)`, x + w - 24, sy + 20, 11, ready ? '#5ee6a0' : PALETTE.muted, 'right', 700);
    wrapText(ctx, unit.ability.desc, x + 24, sy + 40, w - 48, 11.5, PALETTE.muted, 15);
  } else {
    wrapText(ctx, unit.base.blurb, x + 20, sy + 14, w - 40, 12.5, PALETTE.muted, 17);
  }
}

function drawButton(ctx, button, enabled = true, primary = false) {
  ctx.save();
  if (primary && enabled) { ctx.shadowColor = 'rgba(242,193,78,0.55)'; ctx.shadowBlur = 14; }
  roundRect(ctx, button.x, button.y, button.w, button.h, 11);
  ctx.fillStyle = !enabled ? 'rgba(255,255,255,0.06)' : primary ? '#f2c14e' : 'rgba(16,90,104,0.95)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = enabled ? 'rgba(242,193,78,0.85)' : 'rgba(255,243,214,0.16)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2, 15,
    !enabled ? 'rgba(185,214,210,0.45)' : primary ? '#4a3205' : PALETTE.cream, 'center', 800);
  ctx.restore();
}

function drawRightPanel(ctx, game, t) {
  const x = PANEL.rightX, y = PANEL.topY, w = PANEL.rightW, h = 496;
  panel(ctx, x, y, w, h);
  text(ctx, 'OBJECTIVE', x + 20, y + 26, 11.5, PALETTE.muted, 'left', 800);
  wrapText(ctx, game.mission.objective, x + 20, y + 50, w - 40, 17, PALETTE.goldSoft, 22, 800);
  const foes = game.aliveFoes().length, squad = game.alivePlayers().length;
  text(ctx, `Squad ${squad}  ·  Raiders ${foes}  ·  Round ${game.round}${game.mission.kind === 'defend' ? ` / ${game.mission.rounds}` : ''}`,
    x + 20, y + 96, 13.5, PALETTE.cream, 'left', 700);

  // Phase guidance — always tells the player what to do next.
  const unit = game.active;
  let guide = '';
  if (game.mode === 'play' && unit) {
    if (unit.side === 'enemy') guide = `${unit.name} is acting…`;
    else if (game.phase === 'move') guide = `${unit.name}: click a blue tile to move, or a red-ringed foe to strike now.`;
    else if (game.phase === 'action') guide = `${unit.name}: Attack, Ability, or Wait. Undo returns to the start tile.`;
    else if (game.phase === 'target') guide = 'Choose a target in the red zone.';
    else if (game.phase === 'ability') guide = `Aim ${unit.ability.name}, then click to unleash. Esc cancels.`;
    else if (game.phase === 'forecast') guide = 'Check the forecast, then Confirm or Cancel.';
    else guide = '…';
  }
  roundRect(ctx, x + 14, y + 112, w - 28, 62, 10);
  ctx.fillStyle = 'rgba(242,193,78,0.12)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.stroke();
  wrapText(ctx, guide, x + 26, y + 130, w - 52, 13.5, PALETTE.cream, 18, 600);

  if (game.forecast) drawForecast(ctx, game);
  else drawActionButtons(ctx, game);

  // Battle log.
  const logY = y + 372;
  text(ctx, 'BATTLE LOG', x + 20, logY, 11.5, PALETTE.muted, 'left', 800);
  game.log.slice(0, 4).forEach((entry, i) => {
    wrapText(ctx, `• ${entry}`, x + 20, logY + 22 + i * 26, w - 40, 12, i === 0 ? PALETTE.cream : PALETTE.muted, 15);
  });
}

function drawActionButtons(ctx, game) {
  const unit = game.active;
  const playerTurn = game.mode === 'play' && unit && unit.side === 'player' && game.phase !== 'anim';
  const canAttack = playerTurn && game.targetsInRange(unit).length > 0;
  const canAbility = playerTurn && game.abilityReady(unit);
  drawButton(ctx, BUTTONS.attack, canAttack, canAttack);
  drawButton(ctx, { ...BUTTONS.ability, label: unit?.ability ? `✦ ${unit.ability.name.split(' ')[0]} [Q]` : '✦ Ability [Q]' }, canAbility, canAbility && !canAttack);
  drawButton(ctx, BUTTONS.wait, playerTurn);
  drawButton(ctx, BUTTONS.undo, playerTurn && !!game.undoSnapshot && !unit.hasActed);
  drawButton(ctx, BUTTONS.help, true);
  drawButton(ctx, { ...BUTTONS.mute, label: game.muted ? 'Muted [M]' : 'Sound [M]' }, true);
}

function drawForecast(ctx, game) {
  const f = game.forecast;
  const attacker = game.unitById(f.attackerId), defender = game.unitById(f.defenderId);
  if (!attacker || !defender) return;
  const x = PANEL.rightX + 14, y = PANEL.topY + 184, w = PANEL.rightW - 28;
  roundRect(ctx, x, y, w, 160, 12);
  ctx.fillStyle = 'rgba(94,36,52,0.55)'; ctx.fill();
  ctx.strokeStyle = '#ef6351'; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, f.ability ? `✦ ${f.ability.name}` : '⚔ ATTACK FORECAST', x + w / 2, y + 20, 13, PALETTE.gold, 'center', 800);
  drawUnitFigure(ctx, attacker, x + 52, y + 66, 0.78, game.time);
  text(ctx, '➤', x + w / 2, y + 62, 22, PALETTE.gold, 'center', 800);
  drawUnitFigure(ctx, defender, x + w - 52, y + 66, 0.78, game.time);
  text(ctx, attacker.name, x + 52, y + 100, 12.5, PALETTE.cream, 'center', 700);
  text(ctx, defender.name, x + w - 52, y + 100, 12.5, PALETTE.cream, 'center', 700);
  text(ctx, `Damage ${f.dmg}${f.lethal ? '  ☠ LETHAL' : ''}   ·   Hit ${f.hit}%`,
    x + w / 2, y + 122, 15.5, f.lethal ? '#ff9d8a' : PALETTE.cream, 'center', 800);
  text(ctx, f.counterDmg ? `Counter: ${f.counterDmg} dmg · ${f.counterHit}% hit${f.counterLethal ? '  ☠' : ''}` : 'No counterattack',
    x + w / 2, y + 144, 13, f.counterLethal ? '#ff9d8a' : PALETTE.muted, 'center', 700);
  drawButton(ctx, BUTTONS.confirm, true, true);
  drawButton(ctx, BUTTONS.cancel, true);
}

function drawBottomBar(ctx, game) {
  panel(ctx, 16, 642, VIEW.w - 32, 62, 'rgba(6,42,54,0.85)');
  text(ctx, 'Move: click blue tile / WASD+Enter   ·   Attack: click foe   ·   Q ability   ·   E wait   ·   U undo   ·   Esc cancel   ·   H help   ·   M mute',
    VIEW.w / 2, 663, 14.5, PALETTE.cream, 'center', 600);
  const hovered = game.hover && game.unitAt(game.hover.x, game.hover.y);
  const terrain = game.hover ? game.terrainAt(game.hover.x, game.hover.y) : null;
  const info = hovered
    ? `${hovered.name} the ${hovered.title} — HP ${hovered.hp}/${hovered.maxHp} · ATK ${hovered.effAtk} · DEF ${hovered.effDef} · on ${terrain.name}`
    : terrain ? `${terrain.name} — move cost ${terrain.passable ? terrain.cost : 'impassable'} · DEF +${terrain.def} · evasion ${terrain.evade}%${terrain.heal ? ` · heals ${terrain.heal}/round` : ''}${terrain.height ? ' · +1 range for ranged units' : ''}`
    : 'Terraces and bamboo shelter your squad. Hills extend archer range. Villages mend wounds each round.';
  text(ctx, info, VIEW.w / 2, 688, 13.5, PALETTE.muted, 'center', 600);
}

// ---------- screens ----------
function drawTitle(ctx, game, t) {
  // Dim the edges, keep the battlefield readable behind the title.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(4,34,46,0.72)');
  grad.addColorStop(0.42, 'rgba(4,34,46,0.18)');
  grad.addColorStop(0.78, 'rgba(4,34,46,0.30)');
  grad.addColorStop(1, 'rgba(4,34,46,0.78)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Gold banner ribbon behind the title.
  const wave = Math.sin(t * 2.4) * 4;
  ctx.fillStyle = 'rgba(242,193,78,0.92)';
  ctx.beginPath();
  ctx.moveTo(300, 150 + wave); ctx.quadraticCurveTo(640, 128 - wave, 980, 150 + wave);
  ctx.lineTo(980, 232 + wave); ctx.quadraticCurveTo(640, 254 - wave, 300, 232 + wave);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b63a2e';
  ctx.beginPath(); ctx.moveTo(300, 150 + wave); ctx.lineTo(258, 172 + wave); ctx.lineTo(300, 194 + wave); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(980, 150 + wave); ctx.lineTo(1022, 172 + wave); ctx.lineTo(980, 194 + wave); ctx.closePath(); ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(4,34,46,0.35)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 3;
  text(ctx, 'MONSOON BANNER', VIEW.w / 2, 188 + wave * 0.4, 64, '#073b4c', 'center', 800, TITLE_FONT);
  ctx.restore();
  text(ctx, 'Archipelago tactics · five banner-keepers against the Ash Raiders', VIEW.w / 2, 282, 19, PALETTE.cream, 'center', 700);
  text(ctx, 'Mission 1 · The Terraces at Dawn — rout the raiders before they burn the harvest',
    VIEW.w / 2, 312, 15.5, PALETTE.goldSoft, 'center', 600);

  drawButton(ctx, BUTTONS.campaign, true, true);
  drawButton(ctx, BUTTONS.skirmish, true);
  const pulse = 0.72 + Math.sin(t * 4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'Click / Enter to begin the campaign', VIEW.w / 2, 634, 16, PALETTE.cream, 'center', 700);
  ctx.restore();
  text(ctx, 'Mouse or WASD + Enter · Q ability · E wait · H help · M mute', VIEW.w / 2, 660, 13.5, PALETTE.muted, 'center', 600);
}

function drawIntro(ctx, game, t) {
  ctx.fillStyle = 'rgba(4,34,46,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 196, 600, 368);
  text(ctx, game.mission.name, VIEW.w / 2, 248, 29, PALETTE.gold, 'center', 800, TITLE_FONT);
  ctx.strokeStyle = 'rgba(242,193,78,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(480, 278); ctx.lineTo(800, 278); ctx.stroke();
  wrapText(ctx, game.mission.intro, 400, 312, 480, 16.5, PALETTE.cream, 24);
  roundRect(ctx, 430, 420, 420, 54, 11);
  ctx.fillStyle = 'rgba(242,193,78,0.14)'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.6)'; ctx.stroke();
  text(ctx, `Objective: ${game.mission.objective}`, VIEW.w / 2, 447, 17, PALETTE.goldSoft, 'center', 800);
  // Squad preview strip.
  game.alivePlayers().forEach((unit, i) => {
    drawUnitFigure(ctx, unit, 500 + i * 70, 516, 0.72, t);
  });
  drawButton(ctx, BUTTONS.begin, true, true);
}

function drawUpgrade(ctx, game, t) {
  ctx.fillStyle = 'rgba(4,34,46,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'VICTORY!', VIEW.w / 2, 196, 58, PALETTE.gold, 'center', 800, TITLE_FONT);
  text(ctx, `${game.mission.short} is safe. The company rests, mends, and learns.`,
    VIEW.w / 2, 244, 17, PALETTE.cream, 'center', 600);
  text(ctx, 'Choose one squad upgrade  (click or press 1–3)', VIEW.w / 2, 282, 15, PALETTE.muted, 'center', 700);
  // Survivors celebrating.
  game.players.forEach((unit, i) => {
    if (unit.alive) drawUnitFigure(ctx, unit, 440 + i * 100, 344 + Math.abs(Math.sin(t * 3 + i)) * -8, 0.9, t);
  });
  const icons = { heart: '♥', blade: '⚔', wind: '≋', shield: '⛨', flag: '⚑', leaf: '❧' };
  game.upgradeChoices.forEach((choice, i) => {
    const r = upgradeCardRect(i);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    roundRect(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fillStyle = 'rgba(8,58,72,0.96)'; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, icons[choice.icon] || '✦', r.x + r.w / 2, r.y + 44, 40, PALETTE.gold, 'center', 800);
    text(ctx, choice.name, r.x + r.w / 2, r.y + 86, 17.5, PALETTE.cream, 'center', 800);
    wrapText(ctx, choice.desc, r.x + 20, r.y + 114, r.w - 40, 13.5, PALETTE.muted, 18);
    text(ctx, `[${i + 1}]`, r.x + r.w / 2, r.y + r.h - 18, 12.5, PALETTE.goldSoft, 'center', 800);
  });
}

function drawEndScreen(ctx, game, t) {
  ctx.fillStyle = 'rgba(4,34,46,0.66)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (game.mode === 'victory') {
    text(ctx, 'THE BANNER FLIES!', VIEW.w / 2, 210, 56, PALETTE.gold, 'center', 800, TITLE_FONT);
    text(ctx, 'Every island in the strait can see it. The monsoon breaks, and the archipelago is free.',
      VIEW.w / 2, 264, 17, PALETTE.cream, 'center', 600);
    game.players.forEach((unit, i) => {
      if (unit.alive) drawUnitFigure(ctx, unit, 440 + i * 100, 372 + Math.abs(Math.sin(t * 3.4 + i)) * -10, 1.05, t);
    });
    // Confetti rain of gold petals.
    for (let i = 0; i < 70; i++) {
      const x = (tileHash(i, 5, 1) * VIEW.w + t * 30) % VIEW.w;
      const y = (tileHash(i, 9, 2) * VIEW.h + t * 90) % VIEW.h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
      ctx.fillStyle = i % 3 ? 'rgba(242,193,78,0.85)' : 'rgba(94,230,160,0.85)';
      ctx.fillRect(-4, -2, 8, 4); ctx.restore();
    }
    drawButton(ctx, { ...BUTTONS.continueBtn, label: 'Back to title' }, true, true);
  } else {
    text(ctx, 'THE BANNER FALLS', VIEW.w / 2, 240, 54, '#ff9d8a', 'center', 800, TITLE_FONT);
    text(ctx, 'Rain washes the ash away. The company will raise the banner again.',
      VIEW.w / 2, 296, 17, PALETTE.cream, 'center', 600);
    drawButton(ctx, BUTTONS.retry, true, true);
  }
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,34,46,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 330, 120, 620, 480);
  text(ctx, 'HOW TO PLAY', VIEW.w / 2, 162, 30, PALETTE.gold, 'center', 800, TITLE_FONT);
  const lines = [
    'Units act one at a time in speed order (chips across the top).',
    'On your turn: move along blue tiles, then Attack, use an Ability, or Wait.',
    'You may also strike first — but then you cannot move afterwards.',
    'The forecast is honest: damage, hit chance and counterattack, before you commit.',
    '',
    'Terrain: bamboo +20% evasion · ruin/village +2 defence · hills +1 archer range.',
    'Villages heal 3 HP each round. Water is impassable — use the bridges.',
    'Abilities recharge over rounds. The Banner Runner rallies neighbours.',
    '',
    'Mouse: click tiles, foes and buttons. Hover any tile for its details.',
    'Keys: WASD/arrows cursor · Enter confirm · Q ability · E wait · U undo',
    'Esc cancel · Tab cycle squad · R restart mission · M mute · H close help',
    '',
    'Win all 4 missions to free the archipelago — or try a Skirmish island.',
  ];
  lines.forEach((line, i) => text(ctx, line, 380, 208 + i * 27, 15, PALETTE.cream, 'left', 550));
  text(ctx, 'Click or press H to close', VIEW.w / 2, 572, 13.5, PALETTE.muted, 'center', 700);
}

// ---------- top-level render ----------
export function render(ctx, game, t) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackdrop(ctx, t);
  drawBoard(ctx, game, t);
  drawUnits(ctx, game, t);
  drawEffects(ctx, game, t);
  drawRain(ctx, t, game.mode === 'title' ? 0.7 : 1);

  if (game.mode !== 'title') {
    drawInitiative(ctx, game, t);
    const focus = (game.hover && game.unitAt(game.hover.x, game.hover.y)) || game.active;
    drawUnitCard(ctx, game, focus, t);
    drawRightPanel(ctx, game, t);
    drawBottomBar(ctx, game);
  } else {
    drawInitiative(ctx, game, t);
    drawTitle(ctx, game, t);
  }

  if (game.mode === 'intro') drawIntro(ctx, game, t);
  if (game.mode === 'upgrade') drawUpgrade(ctx, game, t);
  if (game.mode === 'victory' || game.mode === 'defeat') drawEndScreen(ctx, game, t);
  if (game.helpOpen) drawHelp(ctx);
  ctx.restore();
}
