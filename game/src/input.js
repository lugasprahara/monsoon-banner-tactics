// Mouse + keyboard. Translates raw events into game actions; all rules live
// in world.js. Button rectangles come from config so render/input agree.

import { BOARD, BUTTONS, VIEW, inBoard } from './config.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}
export function tileAtPoint(p) {
  const x = Math.floor((p.x - BOARD.x) / BOARD.tile);
  const y = Math.floor((p.y - BOARD.y) / BOARD.tile);
  return inBoard(x, y) ? { x, y } : null;
}
export function hitButton(p, button) {
  return p.x >= button.x && p.x <= button.x + button.w && p.y >= button.y && p.y <= button.y + button.h;
}
// Upgrade cards on the victory/upgrade screen (render.js uses the same math).
export function upgradeCardRect(i) { return { x: 300 + i * 240, y: 392, w: 216, h: 168 }; }

export function attachInput(canvas, game, hooks) {
  const wake = () => hooks.onFirstInput();

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    game.hover = tileAtPoint(p);
    if (game.hover && game.mode === 'play' && game.phase === 'ability') game.abilityAim = game.hover;
  });

  canvas.addEventListener('click', (event) => {
    wake();
    const p = canvasPoint(canvas, event);
    handleClick(game, p, hooks);
    hooks.onAction();
  });

  window.addEventListener('keydown', (event) => {
    wake();
    if (handleKey(game, event, hooks)) event.preventDefault();
    hooks.onAction();
  });
}

function handleClick(game, p, hooks) {
  if (game.helpOpen) { game.helpOpen = false; return; }
  if (game.mode === 'title') {
    if (hitButton(p, BUTTONS.skirmish)) { game.startSkirmish(game.seed + Math.floor(game.time)); return; }
    game.startCampaign();
    return;
  }
  if (game.mode === 'intro') { game.beginFromIntro(); return; }
  if (game.mode === 'upgrade') {
    game.upgradeChoices.forEach((choice, i) => {
      if (hitButton(p, upgradeCardRect(i))) game.applyUpgrade(choice);
    });
    return;
  }
  if (game.mode === 'victory') { game.mode = 'title'; game.loadMission(0, true); return; }
  if (game.mode === 'defeat') { game.retryMission(); return; }
  if (game.mode !== 'play') return;

  if (hitButton(p, BUTTONS.help)) { game.helpOpen = true; return; }
  if (hitButton(p, BUTTONS.mute)) { hooks.toggleMute(); return; }
  const unit = game.active;
  if (!unit || unit.side !== 'player' || game.phase === 'anim' || game.phase === 'enemy') return;

  if (game.phase === 'forecast') {
    if (hitButton(p, BUTTONS.confirm)) game.confirmForecast();
    else if (hitButton(p, BUTTONS.cancel)) game.cancelToAction();
    return;
  }
  if (hitButton(p, BUTTONS.attack)) { game.beginAttackTargeting(); return; }
  if (hitButton(p, BUTTONS.ability)) { game.beginAbility(); return; }
  if (hitButton(p, BUTTONS.wait)) { game.waitActive(); return; }
  if (hitButton(p, BUTTONS.undo)) { game.undoMove(); return; }

  const tile = tileAtPoint(p);
  if (!tile) return;
  game.cursor = tile;
  const occupant = game.unitAt(tile.x, tile.y);

  if (game.phase === 'ability') { game.confirmAbilityAt(tile.x, tile.y); return; }
  if (occupant && occupant.side === 'enemy' && game.inWeaponRange(unit, occupant)) {
    game.previewAttack(occupant);
    return;
  }
  if (game.phase === 'move' && game.reachable.has(`${tile.x},${tile.y}`)) {
    game.moveActiveTo(tile.x, tile.y);
    return;
  }
  if (occupant) game.say(`${occupant.name} the ${occupant.title} — HP ${occupant.hp}/${occupant.maxHp}, ${game.terrainAt(tile.x, tile.y).name}.`);
}

function handleKey(game, event, hooks) {
  const key = event.key.toLowerCase();
  if (key === 'm') { hooks.toggleMute(); return true; }
  if (key === 'h') { game.helpOpen = !game.helpOpen; return true; }
  if (game.helpOpen) { game.helpOpen = false; return true; }

  if (game.mode === 'title') {
    if (key === 's') game.startSkirmish(game.seed + Math.floor(game.time));
    else if (key === 'enter' || key === ' ') game.startCampaign();
    return true;
  }
  if (game.mode === 'intro') { if (key === 'enter' || key === ' ') game.beginFromIntro(); return true; }
  if (game.mode === 'upgrade') {
    const i = ['1', '2', '3'].indexOf(key);
    if (i >= 0 && game.upgradeChoices[i]) game.applyUpgrade(game.upgradeChoices[i]);
    return true;
  }
  if (game.mode === 'victory') { if (key === 'enter' || key === 'r') { game.mode = 'title'; game.loadMission(0, true); } return true; }
  if (game.mode === 'defeat') { if (key === 'enter' || key === 'r') game.retryMission(); return true; }
  if (game.mode !== 'play') return false;
  if (key === 'r') { game.retryMission(); return true; }

  const unit = game.active;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[key]) {
    const [dx, dy] = dirs[key];
    game.cursor = {
      x: Math.max(0, Math.min(BOARD.cols - 1, game.cursor.x + dx)),
      y: Math.max(0, Math.min(BOARD.rows - 1, game.cursor.y + dy)),
    };
    game.hover = game.cursor;
    if (game.phase === 'ability') game.abilityAim = game.cursor;
    return true;
  }
  if (!unit || unit.side !== 'player' || game.phase === 'anim' || game.phase === 'enemy') return false;
  if (key === 'escape') { game.cancelToAction(); return true; }
  if (key === 'e') { game.waitActive(); return true; }
  if (key === 'q') { game.beginAbility(); return true; }
  if (key === 'u') { game.undoMove(); return true; }
  if (key === 'tab') {
    // Cycle the cursor between living squad members for a quick look.
    const squad = game.alivePlayers();
    const here = squad.findIndex((u) => u.x === game.cursor.x && u.y === game.cursor.y);
    const next = squad[(here + 1) % squad.length];
    if (next) { game.cursor = { x: next.x, y: next.y }; game.hover = game.cursor; }
    return true;
  }
  if (key === 'enter' || key === ' ') {
    if (game.phase === 'forecast') { game.confirmForecast(); return true; }
    const tile = game.cursor;
    const occupant = game.unitAt(tile.x, tile.y);
    if (game.phase === 'ability') game.confirmAbilityAt(tile.x, tile.y);
    else if (occupant && occupant.side === 'enemy' && game.inWeaponRange(unit, occupant)) game.previewAttack(occupant);
    else if (game.phase === 'move' && game.reachable.has(`${tile.x},${tile.y}`)) game.moveActiveTo(tile.x, tile.y);
    else if (tile.x === unit.x && tile.y === unit.y && game.phase === 'move') game.phase = 'action';
    return true;
  }
  return false;
}
