// Entry point: read ?seed= and ?shot=, build the pass, wire the keyboard,
// and redraw after every turn. The game is turn-based; nothing moves on a
// timer, so a screenshot is always a real, settled frame.

import { createGame, act, regionAt } from './world.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000);
let game = createGame(seed);
if (params.get('shot')) stageShot(params.get('shot'), game);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

function paint() {
  draw(ctx, game);
  const region = regionAt(game.player.x, game.player.y);
  status.textContent = `Seed ${game.seed}, region ${region.n} ${region.name}, HP ${game.player.hp}, turn ${game.turn}. ${game.log[game.log.length - 1] || ''}`;
}
paint();

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
const ACTIONS = {
  '.': { type: 'wait' }, ' ': { type: 'wait' },
  g: { type: 'take' }, e: { type: 'interact' },
  t: { type: 'throw' }, r: { type: 'eat' },
};
// Capital B/L are bell and lantern, so lowercase b/l stay diagonal/right moves.
const SHIFT_ACTIONS = { B: { type: 'bell' }, L: { type: 'lantern' }, N: 'new-seed' };

addEventListener('keydown', (event) => {
  const key = event.key;
  if (key.startsWith('Arrow') || key === ' ') event.preventDefault();
  if (SHIFT_ACTIONS[key] === 'new-seed') {
    const next = String(Math.floor(Math.random() * 900000) + 100000);
    location.search = `?seed=${next}`;
    return;
  }
  if (SHIFT_ACTIONS[key]) { act(game, SHIFT_ACTIONS[key]); paint(); return; }
  if (key >= '1' && key <= '3') { act(game, { type: 'drop', slot: Number(key) - 1 }); paint(); return; }
  const move = MOVES[key] || MOVES[key.toLowerCase()];
  if (move) { act(game, { type: 'move', dx: move[0], dy: move[1] }); paint(); return; }
  const action = ACTIONS[key] || ACTIONS[key.toLowerCase()];
  if (action) { act(game, action); paint(); }
});

// Clicking a neighbouring tile steps (or bump-fights) that way, for mouse play.
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (event.clientY - rect.top) * (VIEW_H / rect.height);
  const tileX = Math.floor((x - 14) / 15);
  const tileY = Math.floor((y - 58) / 15);
  const dx = Math.sign(tileX - game.player.x);
  const dy = Math.sign(tileY - game.player.y);
  if (dx || dy) { act(game, { type: 'move', dx, dy }); paint(); }
});
