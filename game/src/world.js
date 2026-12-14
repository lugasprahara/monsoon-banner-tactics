// Monsoon Banner — the full simulation: campaign, initiative turns, movement,
// combat forecasts, abilities, enemy AI, objectives and animation state.
// Pure logic (no DOM), so it can be imported and tested headlessly.

import { BOARD, CLASSES, MISSIONS, SQUAD_NAMES, SQUAD_ORDER, TERRAIN, UPGRADES, inBoard, manhattan } from './config.js';
import { Rng } from './random.js';

let nextUnitId = 1;

export class Unit {
  constructor(classKey, x, y, bonuses = {}) {
    const base = CLASSES[classKey];
    this.id = nextUnitId++;
    this.classKey = classKey;
    this.name = base.side === 'player' ? (SQUAD_NAMES[classKey] || base.short) : base.short;
    this.title = base.name;
    this.side = base.side;
    this.x = x; this.y = y;
    this.maxHp = base.hp + (bonuses.hp || 0);
    this.hp = this.maxHp;
    this.move = base.move + (bonuses.move || 0);
    this.atk = base.atk + (bonuses.atk || 0);
    this.def = base.def + (bonuses.def || 0);
    this.speed = base.speed + (bonuses.speed || 0);
    this.rangeMin = base.rangeMin; this.rangeMax = base.rangeMax;
    this.ability = base.ability;
    this.cooldown = 0;
    this.buffAtk = 0; this.buffDef = 0; this.buffRounds = 0;
    this.alive = true;
    this.hasMoved = false; this.hasActed = false;
    this.facing = base.side === 'player' ? 1 : -1;
    this.animX = x; this.animY = y;      // smoothed render position (tiles)
    this.lunge = 0; this.flash = 0; this.deathT = 0; this.bobSeed = this.id * 1.7;
  }
  get base() { return CLASSES[this.classKey]; }
  get effAtk() { return this.atk + this.buffAtk; }
  get effDef() { return this.def + this.buffDef; }
  get hpFrac() { return Math.max(0, this.hp / this.maxHp); }
}

export class Game {
  constructor(seed = 7) {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.mode = 'title';            // title | intro | play | upgrade | victory | defeat
    this.phase = 'move';            // move | action | target | ability | forecast | enemy | anim
    this.missionIndex = 0;
    this.skirmish = false;
    this.bonuses = { hp: 0, atk: 0, def: 0, move: 0, speed: 0 };
    this.carryHp = null;            // squad hp carried between missions
    this.units = [];
    this.map = [];
    this.queue = [];                // initiative order of unit ids
    this.turnIndex = 0;
    this.round = 1;
    this.cursor = { x: 1, y: 3 };
    this.hover = null;
    this.reachable = new Map();     // "x,y" -> {cost, path:[{x,y}]}
    this.attackTiles = new Set();
    this.forecast = null;           // {attackerId, defenderId, ability}
    this.abilityAim = null;         // {x,y} while aiming an ability
    this.undoSnapshot = null;
    this.log = [];
    this.effects = [];              // floating text / projectiles / bursts
    this.sounds = [];               // sound names for main.js to play
    this.shake = 0;
    this.time = 0;
    this.enemyTimer = 0;
    this.enemyPlan = null;
    this.animTimer = 0;
    this.pendingAfterAnim = null;
    this.upgradeChoices = [];
    this.helpOpen = false;
    this.muted = false;
    this.status = '';
    this.loadMission(0, true);
  }

  // ---------- setup ----------
  loadMission(index, forTitle = false) {
    this.missionIndex = index;
    this.skirmish = false;
    const mission = MISSIONS[index];
    this.mission = mission;
    this.map = mission.map.map((row) => row.split(''));
    this.units = [];
    SQUAD_ORDER.forEach((key, i) => {
      const [x, y] = mission.squad[i];
      const unit = new Unit(key, x, y, this.bonuses);
      if (this.carryHp && this.carryHp[key] != null) unit.hp = Math.min(unit.maxHp, Math.max(1, this.carryHp[key]));
      this.units.push(unit);
    });
    for (const [key, x, y] of mission.foes) this.units.push(new Unit(key, x, y));
    this.beginBattle(forTitle);
  }

  startSkirmish(seed) {
    this.skirmish = true;
    this.rng = new Rng(seed);
    const rng = this.rng;
    const glyphs = ['.', '.', '.', 'T', 'T', 'F', 'F', 'H', 'R', 'A'];
    this.map = [];
    for (let y = 0; y < BOARD.rows; y++) {
      const row = [];
      for (let x = 0; x < BOARD.cols; x++) {
        if (x === 5 || x === 6) row.push(rng.chance(55) ? '~' : rng.pick(glyphs));
        else row.push(rng.pick(glyphs));
      }
      this.map.push(row);
    }
    // Guarantee two bridges across the channel.
    for (const y of [rng.int(0, 3), rng.int(4, 7)]) { this.map[y][5] = '='; this.map[y][6] = '='; }
    this.map[3][1] = 'V'; this.map[4][1] = 'V';
    this.mission = { name: 'Skirmish · Uncharted Island', short: 'Uncharted Island', objective: 'Rout the Ash Raiders', kind: 'rout',
      intro: 'A nameless island, a rising storm, and raiders who picked the wrong beach.' };
    this.units = [];
    const spots = [[1, 2], [0, 3], [1, 5], [0, 6], [2, 4]];
    SQUAD_ORDER.forEach((key, i) => this.units.push(new Unit(key, spots[i][0], spots[i][1], this.bonuses)));
    const foeKinds = ['raider', 'raider', 'cinder', 'brute', 'raider', 'cinder', 'raider'];
    const used = new Set();
    for (const kind of foeKinds) {
      let x = 10, y = 3, guard = 0;
      do { x = rng.int(8, 11); y = rng.int(0, 7); guard++; }
      while ((used.has(`${x},${y}`) || !TERRAIN[this.map[y][x]].passable) && guard < 60);
      used.add(`${x},${y}`);
      this.map[y][x] = this.map[y][x] === '~' ? '.' : this.map[y][x];
      this.units.push(new Unit(kind, x, y));
    }
    this.beginBattle(false);
    this.mode = 'intro';
  }

  beginBattle(forTitle) {
    this.round = 1;
    this.log = [];
    this.effects = [];
    this.forecast = null;
    this.abilityAim = null;
    this.undoSnapshot = null;
    this.buildQueue();
    this.turnIndex = 0;
    this.mode = forTitle ? 'title' : this.mode;
    this.say(`${this.mission.name} — ${this.mission.objective}.`);
    this.startActivation();
  }

  buildQueue() {
    this.queue = this.units.filter((u) => u.alive)
      .sort((a, b) => b.speed - a.speed || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
      .map((u) => u.id);
  }

  // ---------- lookups ----------
  unitById(id) { return this.units.find((u) => u.id === id) || null; }
  unitAt(x, y) { return this.units.find((u) => u.alive && u.x === x && u.y === y) || null; }
  terrainAt(x, y) { return TERRAIN[this.map[y][x]]; }
  get active() { return this.unitById(this.queue[this.turnIndex]); }
  get players() { return this.units.filter((u) => u.side === 'player'); }
  get foes() { return this.units.filter((u) => u.side === 'enemy'); }
  alivePlayers() { return this.players.filter((u) => u.alive); }
  aliveFoes() { return this.foes.filter((u) => u.alive); }
  say(text) { this.log.unshift(text); this.log = this.log.slice(0, 6); this.status = text; }
  sound(name) { this.sounds.push(name); }

  // ---------- movement ----------
  // Dijkstra over terrain costs; occupied tiles block, allies can be passed
  // through but not stopped on.
  computeReachable(unit) {
    const reach = new Map();
    const key = (x, y) => `${x},${y}`;
    const frontier = [{ x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] }];
    reach.set(key(unit.x, unit.y), { cost: 0, path: frontier[0].path });
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const node = frontier.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = node.x + dx, y = node.y + dy;
        if (!inBoard(x, y)) continue;
        const terrain = this.terrainAt(x, y);
        if (!terrain.passable) continue;
        const occupant = this.unitAt(x, y);
        if (occupant && occupant.side !== unit.side) continue;
        const cost = node.cost + terrain.cost;
        if (cost > unit.move) continue;
        const prev = reach.get(key(x, y));
        if (prev && prev.cost <= cost) continue;
        const path = [...node.path, { x, y }];
        reach.set(key(x, y), { cost, path });
        frontier.push({ x, y, cost, path });
      }
    }
    // Cannot end on an ally.
    for (const [k] of [...reach]) {
      const [x, y] = k.split(',').map(Number);
      const occupant = this.unitAt(x, y);
      if (occupant && occupant.id !== unit.id) reach.delete(k);
    }
    return reach;
  }

  rangeBonus(unit) { return this.terrainAt(unit.x, unit.y).height && unit.rangeMax > 1 ? 1 : 0; }
  inWeaponRange(attacker, target) {
    const d = manhattan(attacker, target);
    return d >= attacker.rangeMin && d <= attacker.rangeMax + this.rangeBonus(attacker);
  }
  targetsInRange(unit) {
    return this.units.filter((u) => u.alive && u.side !== unit.side && this.inWeaponRange(unit, u));
  }
  computeAttackTiles(unit) {
    const tiles = new Set();
    const max = unit.rangeMax + this.rangeBonus(unit);
    for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= unit.rangeMin && d <= max) tiles.add(`${x},${y}`);
    }
    return tiles;
  }

  // ---------- combat maths ----------
  hitChance(attacker, defender) {
    const terrain = this.terrainAt(defender.x, defender.y);
    let hit = 88 + (attacker.speed - defender.speed) * 2 - terrain.evade;
    if (this.terrainAt(attacker.x, attacker.y).height) hit += 8;
    return Math.max(45, Math.min(98, hit));
  }
  damageOf(attacker, defender, bonus = 0, ignoreTerrain = false) {
    const terrainDef = ignoreTerrain ? 0 : this.terrainAt(defender.x, defender.y).def;
    return Math.max(1, attacker.effAtk + bonus - defender.effDef - terrainDef);
  }
  // The honest forecast shown before confirming an attack.
  makeForecast(attacker, defender, ability = null) {
    const bonus = ability && ability.key === 'thrust' ? 5 : 0;
    const ignore = !!(ability && ability.key === 'thrust');
    const dmg = this.damageOf(attacker, defender, bonus, ignore);
    const hit = this.hitChance(attacker, defender);
    const canCounter = !ability && defender.alive && this.inWeaponRange(defender, attacker);
    return {
      attackerId: attacker.id, defenderId: defender.id, ability,
      dmg, hit, lethal: dmg >= defender.hp,
      counterDmg: canCounter ? this.damageOf(defender, attacker) : 0,
      counterHit: canCounter ? this.hitChance(defender, attacker) : 0,
      counterLethal: canCounter && this.damageOf(defender, attacker) >= attacker.hp,
    };
  }

  // ---------- turn flow ----------
  startActivation() {
    let guard = 0;
    while (guard++ < 40) {
      if (this.turnIndex >= this.queue.length) { this.endRound(); }
      const unit = this.active;
      if (unit && unit.alive) break;
      this.turnIndex++;
    }
    const unit = this.active;
    if (!unit) return;
    unit.hasMoved = false; unit.hasActed = false;
    this.forecast = null; this.abilityAim = null; this.undoSnapshot = null;
    this.cursor = { x: unit.x, y: unit.y };
    if (unit.side === 'player') {
      this.phase = 'move';
      this.reachable = this.computeReachable(unit);
      this.attackTiles = this.computeAttackTiles(unit);
      if (this.mode === 'play') this.say(`${unit.name} the ${unit.title} — your move.`);
    } else {
      this.phase = 'enemy';
      this.reachable = new Map(); this.attackTiles = new Set();
      this.enemyTimer = 0.55;
      this.enemyPlan = null;
    }
  }

  endRound() {
    this.round++;
    for (const unit of this.units) {
      if (!unit.alive) continue;
      if (unit.cooldown > 0) unit.cooldown--;
      if (unit.buffRounds > 0 && --unit.buffRounds === 0) { unit.buffAtk = 0; unit.buffDef = 0; }
      const heal = this.terrainAt(unit.x, unit.y).heal;
      if (heal && unit.hp < unit.maxHp) {
        unit.hp = Math.min(unit.maxHp, unit.hp + heal);
        this.addFloat(unit.x, unit.y, `+${heal}`, '#5ee6a0');
      }
    }
    this.buildQueue();
    this.turnIndex = 0;
    this.say(`— Round ${this.round} · rain drums on the banners —`);
    this.checkObjective();
  }

  endActivation() {
    this.forecast = null; this.abilityAim = null;
    if (this.checkObjective()) return;
    this.turnIndex++;
    this.startActivation();
  }

  // ---------- player actions ----------
  moveActiveTo(x, y) {
    const unit = this.active;
    const cell = this.reachable.get(`${x},${y}`);
    if (!unit || !cell || this.phase !== 'move') return false;
    this.undoSnapshot = { x: unit.x, y: unit.y };
    this.animatePath(unit, cell.path);
    unit.x = x; unit.y = y;
    unit.hasMoved = true;
    this.phase = 'action';
    this.reachable = new Map();
    this.attackTiles = this.computeAttackTiles(unit);
    this.cursor = { x, y };
    this.sound('move');
    return true;
  }

  undoMove() {
    const unit = this.active;
    if (!unit || !this.undoSnapshot || unit.hasActed) return false;
    unit.x = this.undoSnapshot.x; unit.y = this.undoSnapshot.y;
    unit.animX = unit.x; unit.animY = unit.y;
    unit.hasMoved = false;
    this.undoSnapshot = null;
    this.phase = 'move';
    this.reachable = this.computeReachable(unit);
    this.attackTiles = this.computeAttackTiles(unit);
    this.cursor = { x: unit.x, y: unit.y };
    this.sound('select');
    return true;
  }

  beginAttackTargeting() {
    const unit = this.active;
    if (!unit || unit.side !== 'player') return false;
    if (!this.targetsInRange(unit).length) { this.say('No enemy in weapon range.'); return false; }
    this.phase = 'target';
    this.attackTiles = this.computeAttackTiles(unit);
    this.sound('select');
    return true;
  }

  previewAttack(defender) {
    const unit = this.active;
    if (!unit || !defender || !this.inWeaponRange(unit, defender)) return false;
    this.forecast = this.makeForecast(unit, defender);
    this.phase = 'forecast';
    this.sound('select');
    return true;
  }

  cancelToAction() {
    this.forecast = null; this.abilityAim = null;
    const unit = this.active;
    this.phase = unit && unit.hasMoved ? 'action' : 'move';
    if (unit && this.phase === 'move') this.reachable = this.computeReachable(unit);
    if (unit) this.attackTiles = this.computeAttackTiles(unit);
  }

  waitActive() {
    const unit = this.active;
    if (!unit || unit.side !== 'player' || this.phase === 'anim') return false;
    this.say(`${unit.name} holds position.`);
    this.sound('select');
    this.endActivation();
    return true;
  }

  // ---------- abilities ----------
  abilityReady(unit) { return !!(unit && unit.ability && unit.cooldown <= 0); }

  beginAbility() {
    const unit = this.active;
    if (!unit || unit.side !== 'player' || !this.abilityReady(unit)) {
      if (unit && unit.ability) this.say(`${unit.ability.name} recharges in ${unit.cooldown} round(s).`);
      return false;
    }
    if (unit.ability.key === 'rally') { this.useRally(unit); return true; }
    this.phase = 'ability';
    this.abilityAim = { x: unit.x, y: unit.y };
    this.attackTiles = this.abilityTiles(unit);
    this.sound('select');
    return true;
  }

  abilityTiles(unit) {
    const tiles = new Set();
    const ab = unit.ability;
    for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= ab.rangeMin && d <= ab.rangeMax) tiles.add(`${x},${y}`);
    }
    return tiles;
  }

  aoeTiles(center, shape) {
    const offsets = shape === 'square'
      ? [[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]
      : [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
    return offsets.map(([dx, dy]) => ({ x: center.x + dx, y: center.y + dy }))
      .filter((t) => inBoard(t.x, t.y));
  }

  confirmAbilityAt(x, y) {
    const unit = this.active;
    if (!unit || this.phase !== 'ability') return false;
    const ab = unit.ability;
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d < ab.rangeMin || d > ab.rangeMax) { this.say('Out of ability range.'); return false; }
    if (ab.key === 'thrust') {
      const target = this.unitAt(x, y);
      if (!target || target.side !== 'enemy') { this.say('Piercing Thrust needs an enemy target.'); return false; }
      this.forecast = this.makeForecast(unit, target, ab);
      this.phase = 'forecast';
      return true;
    }
    if (ab.key === 'mend') {
      const target = this.unitAt(x, y);
      if (!target || target.side !== 'player') { this.say('Mending Tide needs an ally.'); return false; }
      unit.cooldown = ab.cooldown;
      const healed = Math.min(ab.heal, target.maxHp - target.hp);
      target.hp += healed;
      this.addFloat(target.x, target.y, `+${healed}`, '#5ee6a0');
      this.addBurst(target.x, target.y, '#5ee6a0');
      this.say(`${unit.name} mends ${target.name} for ${healed} HP.`);
      this.sound('heal');
      this.finishAction(0.7);
      return true;
    }
    // Area abilities: kite rain / cinder bomb.
    unit.cooldown = ab.cooldown;
    const tiles = this.aoeTiles({ x, y }, ab.aoe);
    const victims = tiles.map((t) => this.unitAt(t.x, t.y)).filter((u) => u && u.side === 'enemy');
    const dmg = ab.key === 'bomb' ? 9 : 7;
    this.addProjectile(unit, { x, y }, ab.key === 'bomb' ? '#ff9d5c' : '#ffe3a3');
    for (const t of tiles) this.addBurst(t.x, t.y, ab.key === 'bomb' ? '#ff9d5c' : '#ffe3a3');
    for (const victim of victims) this.dealDamage(victim, Math.max(1, dmg - Math.floor(victim.effDef / 2)), unit);
    this.say(`${unit.name} unleashes ${ab.name}${victims.length ? ` — ${victims.length} foe(s) caught!` : ' — but hits only rain.'}`);
    this.sound(ab.key === 'bomb' ? 'boom' : 'attack');
    if (ab.key === 'bomb') this.shake = Math.max(this.shake, 6);
    this.finishAction(0.85);
    return true;
  }

  useRally(unit) {
    unit.cooldown = unit.ability.cooldown;
    let rallied = 0;
    for (const ally of this.alivePlayers()) {
      if (ally.id === unit.id || manhattan(unit, ally) > 1) continue;
      ally.buffAtk = 3; ally.buffDef = 2; ally.buffRounds = 2;
      this.addFloat(ally.x, ally.y, 'RALLIED!', '#f2c14e');
      rallied++;
    }
    this.addBurst(unit.x, unit.y, '#f2c14e');
    this.say(rallied ? `${unit.name} raises the banner — ${rallied} ally/allies rallied!` : `${unit.name} raises the banner to the rain.`);
    this.sound('rally');
    this.finishAction(0.7);
  }

  // ---------- resolving attacks ----------
  confirmForecast() {
    if (!this.forecast) return false;
    const attacker = this.unitById(this.forecast.attackerId);
    const defender = this.unitById(this.forecast.defenderId);
    const ability = this.forecast.ability;
    this.forecast = null;
    if (!attacker || !defender) return false;
    if (ability) attacker.cooldown = ability.cooldown;
    this.resolveAttack(attacker, defender, ability);
    this.finishAction(0.9);
    return true;
  }

  resolveAttack(attacker, defender, ability = null) {
    attacker.facing = defender.x >= attacker.x ? 1 : -1;
    attacker.lunge = 1;
    const ranged = manhattan(attacker, defender) > 1;
    if (ranged) this.addProjectile(attacker, defender, attacker.side === 'player' ? '#ffe3a3' : '#ff9d5c');
    const f = this.makeForecast(attacker, defender, ability);
    if (this.rng.chance(f.hit)) {
      const crit = this.rng.chance(10);
      const dmg = crit ? Math.ceil(f.dmg * 1.5) : f.dmg;
      this.dealDamage(defender, dmg, attacker, crit);
      this.say(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}.`);
      this.sound(crit ? 'crit' : 'attack');
      if (crit) this.shake = Math.max(this.shake, 5);
    } else {
      this.addFloat(defender.x, defender.y, 'MISS', '#b9d6d2');
      this.say(`${attacker.name} attacks ${defender.name} — missed in the rain!`);
      this.sound('miss');
    }
    // Counterattack if the defender survives and can reach.
    if (!ability && defender.alive && this.inWeaponRange(defender, attacker)) {
      defender.facing = attacker.x >= defender.x ? 1 : -1;
      defender.lunge = 1;
      if (this.rng.chance(f.counterHit)) {
        this.dealDamage(attacker, f.counterDmg, defender);
        this.say(`${defender.name} counters for ${f.counterDmg}.`);
      } else {
        this.addFloat(attacker.x, attacker.y, 'MISS', '#b9d6d2');
        this.say(`${defender.name}'s counter splashes wide.`);
      }
    }
  }

  dealDamage(target, dmg, source = null, crit = false) {
    target.hp -= dmg;
    target.flash = 1;
    this.addFloat(target.x, target.y, crit ? `${dmg}!` : `${dmg}`, target.side === 'player' ? '#ff9d8a' : '#ffe3a3');
    this.addBurst(target.x, target.y, target.side === 'player' ? '#ef6351' : '#f2c14e');
    if (target.hp <= 0 && target.alive) {
      target.hp = 0; target.alive = false; target.deathT = 0.0001;
      this.say(`${target.name} the ${target.title} is down!`);
      this.sound('down');
      if (target.classKey === 'captain') this.shake = Math.max(this.shake, 9);
    }
  }

  finishAction(delay = 0.8) {
    const unit = this.active;
    if (unit) unit.hasActed = true;
    this.phase = 'anim';
    this.animTimer = delay;
    this.pendingAfterAnim = () => this.endActivation();
  }

  // ---------- enemy AI ----------
  // Score every reachable tile x every target: expected damage, kill bonus,
  // wounded-target preference, terrain defence/evasion, and a penalty for
  // standing where the whole squad can counter. Captains keep their distance
  // when hurt and use Emberfall on clustered squads.
  planEnemy(unit) {
    const reach = this.computeReachable(unit);
    const targets = this.alivePlayers();
    if (!targets.length) return { type: 'wait' };
    let best = null;
    const consider = (plan) => { if (!best || plan.score > best.score) best = plan; };

    // Captain area ability on a cluster.
    if (unit.classKey === 'captain' && this.abilityReady(unit)) {
      for (const [key] of reach) {
        const [x, y] = key.split(',').map(Number);
        for (const target of targets) {
          if (Math.abs(target.x - x) + Math.abs(target.y - y) > 3) continue;
          const caught = this.aoeTiles(target, 'cross')
            .map((t) => this.unitAt(t.x, t.y)).filter((u) => u && u.side === 'player').length;
          if (caught >= 2) consider({ type: 'emberfall', x, y, aimX: target.x, aimY: target.y, score: 40 + caught * 18 });
        }
      }
    }

    for (const [key, cell] of reach) {
      const [x, y] = key.split(',').map(Number);
      const ghost = { ...unit, x, y, effAtk: unit.effAtk, effDef: unit.effDef };
      const terrain = this.terrainAt(x, y);
      const ground = terrain.def * 3 + terrain.evade * 0.25 + (terrain.height ? 4 : 0);
      let acted = false;
      for (const target of targets) {
        const d = Math.abs(target.x - x) + Math.abs(target.y - y);
        const maxRange = unit.rangeMax + (terrain.height && unit.rangeMax > 1 ? 1 : 0);
        if (d < unit.rangeMin || d > maxRange) continue;
        acted = true;
        const dmg = Math.max(1, unit.effAtk - target.effDef - this.terrainAt(target.x, target.y).def);
        const hit = this.hitChance(ghost, target);
        let score = dmg * (hit / 100) * 4 + ground;
        if (dmg >= target.hp) score += 60;                    // secure the kill
        score += (1 - target.hpFrac) * 14;                    // finish the wounded
        if (target.classKey === 'tide') score += 6;           // hunt the healer
        if (this.inWeaponRange(target, ghost)) score -= 8;    // avoid counters
        consider({ type: 'attack', x, y, path: cell.path, targetId: target.id, score });
      }
      if (!acted) {
        // Advance toward the nearest player (captain falls back when hurt).
        const nearest = Math.min(...targets.map((t) => Math.abs(t.x - x) + Math.abs(t.y - y)));
        const fleeing = unit.classKey === 'captain' && unit.hpFrac < 0.35;
        const score = (fleeing ? nearest * 3 : -nearest * 3) + ground + (x === unit.x && y === unit.y ? 0.5 : 0);
        consider({ type: 'move', x, y, path: cell.path, score });
      }
    }
    return best || { type: 'wait' };
  }

  runEnemyActivation() {
    const unit = this.active;
    if (!unit || unit.side !== 'enemy') return;
    const plan = this.planEnemy(unit);
    if (plan.type === 'wait') { this.say(`${unit.name} watches the rain.`); this.endActivation(); return; }
    const path = plan.path || this.computeReachable(unit).get(`${plan.x},${plan.y}`)?.path;
    if (path) this.animatePath(unit, path);
    unit.x = plan.x; unit.y = plan.y;
    unit.hasMoved = true;
    this.cursor = { x: unit.x, y: unit.y };
    if (plan.type === 'attack') {
      const target = this.unitById(plan.targetId);
      if (target && target.alive) this.resolveAttack(unit, target);
    } else if (plan.type === 'emberfall') {
      unit.cooldown = unit.ability.cooldown;
      const tiles = this.aoeTiles({ x: plan.aimX, y: plan.aimY }, 'cross');
      for (const t of tiles) this.addBurst(t.x, t.y, '#ff9d5c');
      for (const t of tiles) {
        const victim = this.unitAt(t.x, t.y);
        if (victim && victim.side === 'player') this.dealDamage(victim, 8, unit);
      }
      this.say(`${unit.name} calls Emberfall on the squad!`);
      this.sound('boom'); this.shake = Math.max(this.shake, 7);
    } else {
      this.say(`${unit.name} advances through the rain.`);
      this.sound('move');
    }
    this.finishAction(0.95);
  }

  // ---------- objectives / campaign ----------
  checkObjective() {
    if (this.mode !== 'play') return false;
    const kind = this.mission.kind;
    const captainDown = !this.foes.some((u) => u.classKey === 'captain' && u.alive);
    const routed = this.aliveFoes().length === 0;
    let won = false;
    if (kind === 'rout') won = routed;
    else if (kind === 'defend') won = routed || this.round > this.mission.rounds;
    else if (kind === 'captain') won = captainDown;
    else if (kind === 'boss') won = captainDown && this.aliveFoes().length <= 2;
    if (this.alivePlayers().length === 0) { this.mode = 'defeat'; this.sound('defeat'); this.say('The banner falls into the mud…'); return true; }
    if (!won) return false;
    this.carryHp = {};
    for (const p of this.players) this.carryHp[p.classKey] = p.alive ? Math.min(p.maxHp, p.hp + 6) : Math.ceil(p.maxHp / 2);
    this.upgradeChoices = this.rng.shuffle(UPGRADES).slice(0, 3);
    this.mode = (this.skirmish || this.missionIndex >= MISSIONS.length - 1) ? 'victory' : 'upgrade';
    this.sound('victory');
    this.say(this.mode === 'victory' ? 'The banner flies over a free archipelago!' : 'Victory! The village breathes again.');
    return true;
  }

  applyUpgrade(upgrade) {
    if (upgrade.key === 'vigor') { this.bonuses.hp += 4; for (const p of this.players) { p.maxHp += 4; p.hp = Math.min(p.maxHp, p.hp + 8); } }
    if (upgrade.key === 'edges') this.bonuses.atk += 1;
    if (upgrade.key === 'sandals') this.bonuses.move += 1;
    if (upgrade.key === 'lacquer') this.bonuses.def += 1;
    if (upgrade.key === 'drills') this.bonuses.speed += 2;
    if (upgrade.key === 'herbs') { this.carryHp = null; for (const p of this.players) p.hp = p.maxHp; }
    if (this.carryHp && upgrade.key !== 'herbs') {
      for (const p of this.players) this.carryHp[p.classKey] = p.hp;
    }
    this.say(`Squad upgrade: ${upgrade.name}.`);
    this.loadMission(this.missionIndex + 1);
    this.mode = 'intro';
  }

  startCampaign() {
    this.bonuses = { hp: 0, atk: 0, def: 0, move: 0, speed: 0 };
    this.carryHp = null;
    this.rng = new Rng(this.seed);
    this.loadMission(0);
    this.mode = 'intro';
  }

  beginFromIntro() {
    this.mode = 'play';
    this.buildQueue();
    this.turnIndex = 0;
    this.startActivation();
    this.sound('rally');
  }

  retryMission() {
    if (this.skirmish) { this.startSkirmish(this.seed); return; }
    this.loadMission(this.missionIndex);
    this.mode = 'intro';
  }

  // ---------- effects & animation ----------
  animatePath(unit, path) {
    unit.pathAnim = path.map((p) => ({ ...p }));
    unit.pathT = 0;
    if (path.length > 1) unit.facing = path[path.length - 1].x >= path[0].x ? 1 : -1;
  }
  addFloat(x, y, text, color) {
    this.effects.push({ type: 'float', x, y, text, color, t: 0, dur: 1.15 });
  }
  addBurst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.effects.push({ type: 'spark', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 - 0.6, color, t: 0, dur: 0.55 });
    }
  }
  addProjectile(from, to, color) {
    this.effects.push({ type: 'projectile', x: from.x, y: from.y, tx: to.x, ty: to.y, color, t: 0, dur: 0.38 });
  }

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    for (const unit of this.units) {
      if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt * 3.2);
      if (unit.lunge > 0) unit.lunge = Math.max(0, unit.lunge - dt * 3.4);
      if (!unit.alive && unit.deathT > 0 && unit.deathT < 1) unit.deathT = Math.min(1, unit.deathT + dt * 1.6);
      if (unit.pathAnim && unit.pathAnim.length > 1) {
        unit.pathT += dt * 5.2;
        const seg = Math.min(unit.pathAnim.length - 2, Math.floor(unit.pathT));
        const frac = Math.min(1, unit.pathT - seg);
        const a = unit.pathAnim[seg], b = unit.pathAnim[seg + 1];
        unit.animX = a.x + (b.x - a.x) * frac;
        unit.animY = a.y + (b.y - a.y) * frac;
        if (unit.pathT >= unit.pathAnim.length - 1) { unit.pathAnim = null; unit.animX = unit.x; unit.animY = unit.y; }
      } else {
        unit.animX += (unit.x - unit.animX) * Math.min(1, dt * 14);
        unit.animY += (unit.y - unit.animY) * Math.min(1, dt * 14);
      }
    }
    this.effects = this.effects.filter((e) => (e.t += dt) < e.dur);
    if (this.mode !== 'play') return;
    if (this.phase === 'anim') {
      this.animTimer -= dt;
      if (this.animTimer <= 0 && this.pendingAfterAnim) {
        const next = this.pendingAfterAnim;
        this.pendingAfterAnim = null;
        next();
      }
    } else if (this.phase === 'enemy') {
      this.enemyTimer -= dt;
      if (this.enemyTimer <= 0) this.runEnemyActivation();
    }
  }
}
