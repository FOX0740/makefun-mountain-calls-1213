// World generation and the turn rules. No drawing and no DOM in here, so the
// same code can be driven headlessly by tests and by the screenshot staging.
//
// The pass is nine connected regions in a 3x3 grid. A carved trail links the
// region centres in order 1..9, so the pass is always traversable; shortcuts
// across ice, scree and curse mist are where gear earns its pack slot.

import { COLS, ROWS, REGION_W, REGION_H, REGIONS, GEAR, GEAR_KEYS, HAZARDS, QUESTS, ENEMY_KINDS, PACK_LIMIT, START_HP, START_RATIONS } from './config.js';
import { makeRng } from './random.js';

export const idx = (x, y) => y * COLS + x;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export function regionAt(x, y) {
  const rx = Math.min(2, Math.floor(x / REGION_W));
  const ry = Math.min(2, Math.floor(y / REGION_H));
  return REGIONS[ry * 3 + rx];
}
const centre = (n) => ({
  x: ((n - 1) % 3) * REGION_W + Math.floor(REGION_W / 2),
  y: Math.floor((n - 1) / 3) * REGION_H + Math.floor(REGION_H / 2),
});

const BIOME_FILL = {
  pine:  [['T', 0.16], ['#', 0.05], ['.', 0.79]],
  grass: [['"', 0.22], ['T', 0.05], ['.', 0.73]],
  mist:  [['%', 0.30], ['#', 0.08], ['.', 0.62]],
  scree: [['^', 0.30], ['#', 0.10], ['.', 0.60]],
  rock:  [['#', 0.20], ['^', 0.08], ['.', 0.72]],
  ice:   [['~', 0.34], ['#', 0.08], ['.', 0.58]],
};
export const SOLID = new Set(['#', 'T', 'A']); // rock, pine, avalanche boulder

export function createGame(seed) {
  const rng = makeRng(seed);
  const tiles = new Array(COLS * ROWS).fill('.');
  const explored = new Array(COLS * ROWS).fill(false);

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) { tiles[idx(x, y)] = '#'; continue; }
      const fill = BIOME_FILL[regionAt(x, y).biome];
      let roll = rng.next();
      for (const [glyph, p] of fill) { if (roll < p) { tiles[idx(x, y)] = glyph; break; } roll -= p; }
    }
  }

  // Carve the pass trail through all nine region centres (snake order).
  const order = [1, 2, 3, 6, 5, 4, 7, 8, 9];
  const carve = (x, y) => { if (inBounds(x, y)) tiles[idx(x, y)] = ':'; };
  for (let i = 0; i < order.length - 1; i += 1) {
    let { x, y } = centre(order[i]);
    const end = centre(order[i + 1]);
    while (x !== end.x) { carve(x, y); carve(x, y + 1); x += Math.sign(end.x - x); }
    while (y !== end.y) { carve(x, y); carve(x + 1, y); y += Math.sign(end.y - y); }
    carve(x, y);
  }
  for (const n of order) { const c = centre(n); carve(c.x, c.y); }

  const freeNear = (cx, cy, tries = 200) => {
    for (let t = 0; t < tries; t += 1) {
      const x = cx + rng.int(-7, 7); const y = cy + rng.int(-3, 3);
      if (inBounds(x, y) && !SOLID.has(tiles[idx(x, y)]) && !HAZARDS[tiles[idx(x, y)]]) return { x, y };
    }
    return { x: cx, y: cy };
  };

  // One quest per seed, in a high region (7-9), with a true clue at the cairn.
  const questKind = ['relic', 'curse', 'beast'][Math.abs(Number(seed) || 0) % 3] || 'relic';
  const questRegion = rng.int(7, 9);
  const qc = centre(questRegion);
  const goal = freeNear(qc.x, qc.y);
  tiles[idx(goal.x, goal.y)] = questKind === 'relic' ? '*' : questKind === 'curse' ? 'X' : '.';
  const compass = goal.x < qc.x - 2 ? 'west' : goal.x > qc.x + 2 ? 'east' : 'heart';
  const clue = questKind === 'relic'
    ? `True clue: the Sun Relic * lies in Region ${questRegion} (${REGIONS[questRegion - 1].name}), ${compass === 'heart' ? 'at its heart' : `to the ${compass}`}. It is real; trust it.`
    : questKind === 'curse'
      ? `True clue: the curse X festers in Region ${questRegion} (${REGIONS[questRegion - 1].name}), ${compass === 'heart' ? 'at its heart' : `to the ${compass}`}. Only a Storm Bell breaks it.`
      : `True clue: the Beast B dens in Region ${questRegion} (${REGIONS[questRegion - 1].name}), ${compass === 'heart' ? 'at its heart' : `to the ${compass}`}. Wound it, do not kill it.`;

  const cairnC = centre(2);
  const cairn = freeNear(cairnC.x, cairnC.y);
  tiles[idx(cairn.x, cairn.y)] = '?';

  // Gear: every piece exists somewhere in regions 1-6, so a route can be
  // planned, but the 3-slot pack forces leaving half of it behind.
  const gearSpots = rng.shuffle(GEAR_KEYS).map((key, i) => {
    const c = centre(1 + (i % 6));
    const spot = freeNear(c.x, c.y);
    return { key, x: spot.x, y: spot.y, taken: false };
  });
  // The bell must be reachable before a curse quest can be finished.
  if (questKind === 'curse') {
    const bell = gearSpots.find((g) => g.key === 'bell');
    const c = centre(rng.int(2, 5));
    const spot = freeNear(c.x, c.y);
    bell.x = spot.x; bell.y = spot.y;
  }

  const enemies = [];
  const spawn = (kind, regionN) => {
    const c = centre(regionN);
    const spot = freeNear(c.x, c.y);
    const base = ENEMY_KINDS[kind];
    enemies.push({ kind, x: spot.x, y: spot.y, hp: base.hp, maxHp: base.hp, stun: 0, lure: null, charge: null });
  };
  spawn('wolf', 2); spawn('goat', 4); spawn('wolf', 6); spawn('wraith', 3);
  spawn('goat', 5); spawn('wraith', 8); spawn('wolf', 7); spawn('wraith', 6);
  if (questKind === 'beast') {
    enemies.push({ kind: 'beast', x: goal.x, y: goal.y, hp: ENEMY_KINDS.beast.hp, maxHp: ENEMY_KINDS.beast.hp, stun: 0, lure: null, charge: null });
  }

  const start = centre(1);
  tiles[idx(start.x, start.y)] = '<';
  const game = {
    seed, rng, tiles, explored, enemies, gearSpots, cairn, goal, clue,
    questKind, questRegion, phase: 'out', // out -> return -> won | dead
    player: { x: start.x, y: start.y, hp: START_HP, maxHp: START_HP, pack: [], rations: START_RATIONS, stones: 3, lanternOn: false },
    turn: 0, clueRead: false, questDone: false, kills: 0, log: [],
    storm: false, outcome: null,
  };
  say(game, `Seed ${seed}. Quest: ${QUESTS[questKind].title}. ${QUESTS[questKind].verb}`);
  say(game, 'Read the cairn ? in Region 2 for a true clue. Pack holds 3 gear.');
  reveal(game);
  return game;
}

export function say(game, text) {
  game.log.push(text);
  if (game.log.length > 40) game.log.shift();
}
export const has = (game, key) => game.player.pack.includes(key);
export function sightRadius(game) {
  let r = 7;
  if (game.player.lanternOn && has(game, 'lantern')) r += 3;
  if (game.storm) r -= 2;
  return Math.max(4, r);
}
function reveal(game) {
  const r = sightRadius(game) + 3;
  const { x, y } = game.player;
  for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) {
    if (dx * dx + dy * dy <= r * r && inBounds(x + dx, y + dy)) game.explored[idx(x + dx, y + dy)] = true;
  }
}
const enemyAt = (game, x, y) => game.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function hurtPlayer(game, dmg, why) {
  game.player.hp -= dmg;
  say(game, `${why} (-${dmg} HP, ${Math.max(0, game.player.hp)} left)`);
  if (game.player.hp <= 0 && game.phase !== 'dead') {
    game.phase = 'dead';
    game.outcome = { won: false, cause: why, turns: game.turn };
    say(game, 'You die on the pass. Permadeath: this run is over.');
  }
}

// The return journey: finishing the quest changes the pass behind you.
export function beginReturn(game) {
  game.phase = 'return';
  game.questDone = true;
  game.storm = true;
  const rng = game.rng;
  let dropped = 0;
  for (let t = 0; t < 400 && dropped < 26; t += 1) {
    const x = rng.int(2, COLS - 3); const y = rng.int(2, ROWS - 3);
    const region = regionAt(x, y).n;
    if (region >= 4 && region <= 6 && tiles0(game, x, y) === ':' && dist(game.player, { x, y }) > 4) {
      game.tiles[idx(x, y)] = 'A'; dropped += 1; // avalanche boulders on the trail
    }
  }
  for (let i = 0; i < game.tiles.length; i += 1) {
    if (game.tiles[i] === '~' && rng.chance(0.35)) game.tiles[i] = '='; // ice melts to meltwater
    if (game.tiles[i] === '%' && rng.chance(0.4)) game.tiles[i] = '.';  // mist thins
  }
  for (const regionN of [5, 4, 2]) {
    const c = centre(regionN);
    game.enemies.push({ kind: 'wolf', x: c.x + rng.int(-4, 4), y: c.y + rng.int(-2, 2), hp: 6, maxHp: 6, stun: 0, lure: null, charge: null });
  }
  say(game, 'THE PASS HAS CHANGED: avalanche A blocks the trail in Regions 4-6, ice melts to =, a storm cuts your sight, wolves descend. Get back to < in Pinefoot.');
}
const tiles0 = (game, x, y) => game.tiles[idx(x, y)];

function finishQuest(game, how) {
  say(game, how);
  beginReturn(game);
}

function bumpAttack(game, enemy) {
  let dmg = 3 + (has(game, 'axe') ? 2 : 0) + (has(game, 'crampons') ? 1 : 0);
  if (tiles0(game, game.player.x, game.player.y) === '^' && !has(game, 'rope')) dmg -= 1; // bad footing
  enemy.hp -= dmg;
  const name = ENEMY_KINDS[enemy.kind].name;
  say(game, `You hit the ${name} for ${dmg} (${Math.max(0, enemy.hp)}/${enemy.maxHp} HP).`);
  if (enemy.kind === 'beast' && enemy.hp <= 6 && enemy.hp > 0) {
    enemy.hp = 0; game.kills += 1;
    finishQuest(game, 'The Beast breaks and flees over the ridge. Driven out, not slain.');
  } else if (enemy.hp <= 0) {
    game.kills += 1;
    say(game, enemy.kind === 'beast' ? 'The Beast dies. The pass is quiet, but the quest asked for exile.' : `The ${name} falls.`);
    if (enemy.kind === 'beast' && game.questKind === 'beast' && !game.questDone) beginReturn(game);
    if (game.rng.chance(0.5)) { game.player.stones += 1; say(game, 'You pocket a throwing stone.'); }
  }
}

function enemyTurn(game) {
  const p = game.player;
  for (const e of game.enemies) {
    if (e.hp <= 0 || game.phase === 'dead' || game.phase === 'won') continue;
    if (e.stun > 0) { e.stun -= 1; continue; }
    const d = dist(e, p);
    const target = e.lure && d > 1 ? e.lure : p;
    if (e.lure && e.x === e.lure.x && e.y === e.lure.y) e.lure = null;
    if (d > sightRadius(game) + 2 && !e.lure) continue; // dormant until you are near
    if (d === 1 && target === p) {
      hurtPlayer(game, ENEMY_KINDS[e.kind].dmg, `The ${ENEMY_KINDS[e.kind].name} mauls you`);
      continue;
    }
    let dx = Math.sign(target.x - e.x); let dy = Math.sign(target.y - e.y);
    if (e.kind === 'goat' && (e.x === p.x || e.y === p.y) && d <= 5 && d > 1) {
      // Telegraph then charge: sidestepping is the ordinary-encounter choice.
      if (!e.charge) { e.charge = { dx: Math.sign(p.x - e.x), dy: Math.sign(p.y - e.y) }; say(game, 'The Crag Goat lowers its horns — it will charge straight. Sidestep!'); continue; }
      dx = e.charge.dx * 2; dy = e.charge.dy * 2; e.charge = null;
    } else e.charge = null;
    const nx = e.x + dx; const ny = e.y + dy;
    if (!inBounds(nx, ny)) continue;
    if (nx === p.x && ny === p.y) { hurtPlayer(game, ENEMY_KINDS[e.kind].dmg, `The ${ENEMY_KINDS[e.kind].name} slams into you`); continue; }
    const tile = tiles0(game, nx, ny);
    const blocked = SOLID.has(tile) && e.kind !== 'wraith';
    if (blocked || enemyAt(game, nx, ny)) continue;
    if (e.kind === 'wolf' && has(game, 'salt') && dist({ x: nx, y: ny }, p) <= 1) continue;
    e.x = nx; e.y = ny;
    if (HAZARDS[tile] && e.kind !== 'wraith') {
      e.hp -= 2;
      if (e.hp <= 0) { game.kills += 1; say(game, `The ${ENEMY_KINDS[e.kind].name} slips on ${HAZARDS[tile].name} and falls.`); }
    }
  }
}

// One player action = one turn. Returns true when a turn was spent.
export function act(game, action) {
  if (game.phase === 'dead' || game.phase === 'won') return false;
  const p = game.player;
  let spent = true;

  if (action.type === 'move') {
    const nx = p.x + action.dx; const ny = p.y + action.dy;
    if (!inBounds(nx, ny)) return false;
    const foe = enemyAt(game, nx, ny);
    if (foe) bumpAttack(game, foe);
    else {
      const tile = tiles0(game, nx, ny);
      if (SOLID.has(tile)) { say(game, tile === 'A' ? 'Avalanche boulders block the trail. Go around.' : 'Rock and pine block you.'); return false; }
      p.x = nx; p.y = ny;
      const hazard = HAZARDS[tile];
      if (hazard && !has(game, hazard.needs)) hurtPlayer(game, 2, hazard.hurt.replace(/ \(-2 HP\)\.?/, ''));
      else if (hazard) say(game, `Your ${GEAR[hazard.needs].name} makes the ${hazard.name} safe.`);
      if (tile === '=') say(game, 'Meltwater soaks your boots; the ice you crossed is gone.');
      const gear = game.gearSpots.find((g) => !g.taken && g.x === nx && g.y === ny);
      if (gear) say(game, `${GEAR[gear.key].glyph} ${GEAR[gear.key].name} here: ${GEAR[gear.key].blurb}. Press G to take (pack ${p.pack.length}/${PACK_LIMIT}).`);
      if (tile === '?' && !game.clueRead) say(game, 'A cairn of stacked stones. Press E to read its carving.');
      if (tile === '*' && game.questKind === 'relic' && !game.questDone) finishQuest(game, 'You lift the Sun Relic *. It is warm as a held coal.');
      if (tile === 'X') say(game, has(game, 'bell') ? 'The curse X pulses. Press E to ring the Storm Bell.' : 'The curse X pulses. Without a Storm Bell it will not break.');
      if (tile === '<' && game.phase === 'return') {
        game.phase = 'won';
        game.outcome = { won: true, cause: 'You came back down alive.', turns: game.turn + 1 };
        say(game, 'You descend into Pinefoot. The mountain lets you go.');
      }
    }
  } else if (action.type === 'wait') {
    say(game, 'You hold still and listen to the pass.');
  } else if (action.type === 'take') {
    const gear = game.gearSpots.find((g) => !g.taken && g.x === p.x && g.y === p.y);
    if (!gear) { say(game, 'No gear underfoot.'); return false; }
    if (p.pack.length >= PACK_LIMIT) { say(game, `Pack full (${PACK_LIMIT}). Press 1-3 to drop a piece first — choose what the mountain demands.`); return false; }
    gear.taken = true; p.pack.push(gear.key);
    say(game, `Took ${GEAR[gear.key].name}. ${GEAR[gear.key].blurb}.`);
  } else if (action.type === 'drop') {
    const key = p.pack[action.slot];
    if (!key) return false;
    p.pack.splice(action.slot, 1);
    game.gearSpots.push({ key, x: p.x, y: p.y, taken: false });
    say(game, `Dropped ${GEAR[key].name}. It stays here if you come back for it.`);
  } else if (action.type === 'interact') {
    const tile = tiles0(game, p.x, p.y);
    if (tile === '?' && !game.clueRead) { game.clueRead = true; say(game, game.clue); }
    else if (tile === 'X' && game.questKind === 'curse' && !game.questDone) {
      if (!has(game, 'bell')) { hurtPlayer(game, 3, 'The curse lashes out at bare hands'); }
      else finishQuest(game, 'You ring the Storm Bell until the curse X cracks like ice on a lake.');
    } else { say(game, 'Nothing to use here.'); return false; }
  } else if (action.type === 'bell') {
    if (!has(game, 'bell')) { say(game, 'You carry no Storm Bell.'); return false; }
    let stunned = 0;
    for (const e of game.enemies) {
      if (e.hp > 0 && dist(e, p) <= 6) {
        if (e.kind === 'wraith') { e.stun = 3; stunned += 1; }
        if (e.kind === 'wolf') e.lure = { x: p.x, y: p.y }; // wolves come to the sound
      }
    }
    say(game, `The Storm Bell tolls: ${stunned} wraith(s) stunned, but every wolf now knows where you are.`);
  } else if (action.type === 'throw') {
    if (p.stones <= 0) { say(game, 'No stones left.'); return false; }
    const foe = game.enemies.filter((e) => e.hp > 0 && dist(e, p) <= 7).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (!foe) { say(game, 'Nothing near enough to lure.'); return false; }
    p.stones -= 1;
    const lure = { x: Math.max(1, Math.min(COLS - 2, foe.x + (foe.x >= p.x ? 4 : -4))), y: foe.y };
    foe.lure = lure;
    say(game, `You throw a stone past the ${ENEMY_KINDS[foe.kind].name}; it turns toward the clatter.`);
  } else if (action.type === 'lantern') {
    if (!has(game, 'lantern')) { say(game, 'You carry no Ember Lantern.'); return false; }
    p.lanternOn = !p.lanternOn;
    say(game, p.lanternOn ? 'Lantern lit: +3 sight, and wraiths hunt its light.' : 'Lantern doused: harder to see, harder to find.');
  } else if (action.type === 'eat') {
    if (p.rations <= 0) { say(game, 'No rations left.'); return false; }
    if (p.hp >= p.maxHp) { say(game, 'You are already full.'); return false; }
    p.rations -= 1; p.hp = Math.min(p.maxHp, p.hp + 8);
    say(game, `You eat a ration (+8 HP, ${p.rations} left).`);
  } else spent = false;

  if (!spent) return false;
  game.turn += 1;
  if (game.phase !== 'dead' && game.phase !== 'won') enemyTurn(game);
  reveal(game);
  return true;
}

// The tactical read on the nearest ordinary encounter, shown in the panel so
// the choice (and its cost) is legible before the player commits a turn.
export function encounterAdvice(game) {
  const p = game.player;
  const near = game.enemies.filter((e) => e.hp > 0 && dist(e, p) <= 6).sort((a, b) => dist(a, p) - dist(b, p));
  if (!near.length) return null;
  const lines = near.slice(0, 3).map((e) => {
    const k = ENEMY_KINDS[e.kind];
    return `${k.glyph} ${k.name} ${e.hp}/${e.maxHp} HP, ${dist(e, p)} away — ${k.note}`;
  });
  const options = [];
  options.push(p.stones > 0 ? `[T] throw stone (${p.stones}): lure it away` : '[T] no stones');
  options.push(has(game, 'bell') ? '[B] ring bell: stuns wraiths, draws wolves' : '[B] no bell carried');
  options.push(has(game, 'salt') ? 'Salt: wolves keep 1 tile off' : 'No salt: wolves close in');
  options.push('Bump to fight; scree ^/ice ~ hurt pursuers too');
  return { lines, options };
}
