// Deterministic screenshot scenes (?shot=cover|battle|ability|victory&seed=7).
// Each arranges a rich, honest mid-game state from the seeded simulation —
// no fake UI, everything shown is a state real play can reach.

export function setupShot(game, name) {
  if (name === 'cover') {
    game.loadMission(0, true);
    game.mode = 'title';
    game.time = 3.2;
    return true;
  }
  if (name === 'battle') {
    // Mid-battle on the village defence: archer on a hill lining up a shot,
    // move zone + forecast panel visible.
    game.startCampaign();
    game.loadMission(1);
    game.mode = 'play';
    place(game, 'spear', 5, 3); place(game, 'archer', 7, 3);
    place(game, 'tide', 4, 4); place(game, 'ember', 5, 5); place(game, 'banner', 6, 4);
    const foes = game.foes;
    moveUnit(foes[0], 8, 3); moveUnit(foes[1], 9, 3); moveUnit(foes[2], 10, 2);
    moveUnit(foes[3], 9, 4); moveUnit(foes[4], 8, 6); moveUnit(foes[5], 10, 6); moveUnit(foes[6], 11, 5);
    wound(game, 'spear', 9); wound(game, 'banner', 6);
    foes[0].hp -= 8; foes[3].hp -= 11;
    game.round = 3;
    setActive(game, 'archer');
    game.reachable = game.computeReachable(game.active);
    game.attackTiles = game.computeAttackTiles(game.active);
    game.phase = 'move';
    game.previewAttack(foes[1]);           // forecast vs the raider at range 2
    game.hover = { x: foes[1].x, y: foes[1].y };
    game.log = [
      'Sinta the Kite Archer — your move.',
      'Damar hits Ash Raider for 8.',
      'Ash Brute advances through the rain.',
      'Laras mends Rara for 12 HP.',
    ];
    game.time = 5.6;
    return true;
  }
  if (name === 'ability') {
    // Ember Smith aiming a Cinder Bomb at a clustered raiding party.
    game.startCampaign();
    game.loadMission(2);
    game.mode = 'play';
    place(game, 'spear', 5, 3); place(game, 'archer', 4, 5);
    place(game, 'tide', 3, 6); place(game, 'ember', 6, 3); place(game, 'banner', 5, 6);
    const foes = game.foes;
    moveUnit(foes[0], 8, 3); moveUnit(foes[1], 9, 2); moveUnit(foes[2], 8, 2);
    moveUnit(foes[3], 9, 4); moveUnit(foes[4], 10, 3); moveUnit(foes[5], 8, 1); moveUnit(foes[6], 7, 3);
    wound(game, 'ember', 5);
    foes[2].hp -= 14;
    game.round = 4;
    setActive(game, 'ember');
    game.active.hasMoved = true;
    game.beginAbility();
    game.abilityAim = { x: 8, y: 3 };
    game.hover = { x: 8, y: 3 };
    game.cursor = { x: 8, y: 3 };
    game.log = [
      'Bimo aims Cinder Bomb — three raiders in the blast!',
      'Rara raises the banner — 2 allies rallied!',
      'Ash Captain calls Emberfall on the squad!',
    ];
    game.time = 7.1;
    return true;
  }
  if (name === 'victory') {
    game.startCampaign();
    game.loadMission(0);
    game.mode = 'upgrade';
    game.round = 6;
    for (const foe of game.foes) { foe.alive = false; foe.hp = 0; foe.deathT = 1; }
    wound(game, 'spear', 7); wound(game, 'tide', 4);
    game.upgradeChoices = game.rng.shuffle(
      // Same pool the real victory screen draws from.
      [{ key: 'vigor', name: 'Monsoon Vigor', desc: 'Whole squad: +4 max HP and heal 8 now.', icon: 'heart' },
       { key: 'edges', name: 'Sharpened Edges', desc: 'Whole squad: +1 attack for the campaign.', icon: 'blade' },
       { key: 'sandals', name: 'Woven Sandals', desc: 'Whole squad: +1 move for the campaign.', icon: 'wind' }],
    );
    game.log = ['Victory! The village breathes again.'];
    game.time = 4.4;
    return true;
  }
  return false;
}

function place(game, classKey, x, y) {
  const unit = game.players.find((u) => u.classKey === classKey);
  if (unit) moveUnit(unit, x, y);
}
function moveUnit(unit, x, y) {
  unit.x = x; unit.y = y; unit.animX = x; unit.animY = y;
}
function wound(game, classKey, amount) {
  const unit = game.players.find((u) => u.classKey === classKey);
  if (unit) unit.hp = Math.max(1, unit.hp - amount);
}
function setActive(game, classKey) {
  game.buildQueue();
  const unit = game.players.find((u) => u.classKey === classKey);
  const index = game.queue.indexOf(unit.id);
  if (index > 0) { game.queue.splice(index, 1); game.queue.unshift(unit.id); }
  game.turnIndex = 0;
  unit.hasMoved = false; unit.hasActed = false;
  game.cursor = { x: unit.x, y: unit.y };
}
