// Screenshot scenes (?shot=cover|encounter|return|end). Each scene drives the
// real rules into a representative moment — gear taken, clue read, quest
// finished, death suffered — so every frame is the game itself, not a mock-up.

import { act, say, beginReturn } from './world.js';

function give(game, keys) {
  game.player.pack = keys.slice();
  for (const spot of game.gearSpots) if (keys.includes(spot.key)) spot.taken = true;
}
function place(game, x, y) {
  game.player.x = x; game.player.y = y;
  act(game, { type: 'wait' }); // spend a real turn so sight/explored update
}
function clearNear(game, radius) {
  for (const e of game.enemies) {
    if (Math.max(Math.abs(e.x - game.player.x), Math.abs(e.y - game.player.y)) <= radius) e.hp = 0;
  }
}

export function stageShot(name, game) {
  if (name === 'encounter') {
    game.clueRead = true;
    give(game, ['rope', 'bell', 'salt']);
    place(game, 27, 15); // Echo Hollow, region 5
    clearNear(game, 8);
    const p = game.player;
    game.enemies.push(
      { kind: 'wolf', x: p.x + 2, y: p.y - 1, hp: 6, maxHp: 6, stun: 0, lure: null, charge: null },
      { kind: 'wraith', x: p.x - 3, y: p.y + 1, hp: 7, maxHp: 7, stun: 0, lure: null, charge: null },
      { kind: 'goat', x: p.x + 5, y: p.y, hp: 8, maxHp: 8, stun: 0, lure: null, charge: null },
    );
    game.player.hp = 17;
    say(game, 'A wolf, a wraith and a goat close in. Stone, bell, salt or scree — pick one.');
    act(game, { type: 'wait' });
    return;
  }
  if (name === 'return') {
    game.clueRead = true;
    give(game, ['crampons', 'axe', 'lantern']);
    game.player.lanternOn = true;
    place(game, 44, 24); // high pass, region 9
    clearNear(game, 9);
    beginReturn(game); // avalanche, meltwater, storm, descending wolves
    place(game, 36, 16); // back down into the changed middle regions
    game.player.hp = 14;
    say(game, 'Quest done. The trail home is buried, melted and hunted.');
    return;
  }
  if (name === 'end') {
    game.clueRead = true;
    give(game, ['crampons', 'rope']);
    place(game, 27, 15);
    clearNear(game, 8);
    beginReturn(game);
    const p = game.player;
    game.enemies.push({ kind: 'wolf', x: p.x + 1, y: p.y, hp: 6, maxHp: 6, stun: 0, lure: null, charge: null });
    game.player.hp = 2;
    act(game, { type: 'wait' }); // the wolf's real turn ends the run
    if (game.phase !== 'dead') { game.player.hp = 1; act(game, { type: 'wait' }); }
    return;
  }
  // cover: a few regions in, clue read, a chosen pack, quest in view.
  game.clueRead = true;
  give(game, ['crampons', 'rope', 'bell']);
  place(game, 22, 6); // Goat Steps into Mist Shelf
  clearNear(game, 5);
  say(game, 'Nine regions, one quest, three gear slots. The mountain is calling.');
}
