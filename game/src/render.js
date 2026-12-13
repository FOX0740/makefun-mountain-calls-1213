// Canvas rendering: the ASCII pass on the left, a legible quest/gear panel
// on the right, and the last log lines along the bottom. Text is sized to
// stay readable when a screenshot is shrunk to a contact sheet.

import { COLS, ROWS, REGION_W, REGION_H, REGIONS, GEAR, QUESTS, ENEMY_KINDS, PACK_LIMIT } from './config.js';
import { idx, regionAt, has, sightRadius, encounterAdvice } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const TILE = 15;
const MAP_X = 14;
const MAP_Y = 58;
const PANEL_X = MAP_X + COLS * TILE + 18; // 842
const PANEL_W = VIEW_W - PANEL_X - 14;

const TILE_STYLE = {
  '#': '#8b93a7', 'T': '#3f9e5f', '.': '#4a5568', '"': '#7fae5a', ':': '#c9b458',
  '~': '#7fd4f2', '^': '#d98a4b', '%': '#b48ce8', '=': '#4b9fd9', 'A': '#e8e4da',
  '<': '#ffd75e', '?': '#ffd75e', '*': '#ffe95e', 'X': '#ff5e7a',
};

export function draw(ctx, game) {
  ctx.fillStyle = '#0b0f16';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(ctx, game);
  drawMap(ctx, game);
  drawPanel(ctx, game);
  drawLog(ctx, game);
  if (game.phase === 'dead' || game.phase === 'won') drawOutcome(ctx, game);
}

function text(ctx, s, x, y, size, color, bold = false, align = 'left') {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

function drawHeader(ctx, game) {
  text(ctx, 'WHEN THE MOUNTAIN CALLS', MAP_X, 10, 30, '#ffd75e', true);
  text(ctx, 'an ASCII roguelike of nine regions', MAP_X + 470, 20, 16, '#9fb3c8');
  const phase = game.phase === 'return' ? 'RETURN — the pass has changed' : game.phase === 'out' ? 'OUTWARD — climb the pass' : game.phase.toUpperCase();
  text(ctx, phase, VIEW_W - 14, 14, 19, game.phase === 'return' ? '#ff9d5c' : '#7fd4f2', true, 'right');
}

function drawMap(ctx, game) {
  const p = game.player;
  const sight = sightRadius(game);
  // Region tints and numbers first, so the nine regions read at a glance.
  for (const region of REGIONS) {
    const rx = ((region.n - 1) % 3) * REGION_W;
    const ry = Math.floor((region.n - 1) / 3) * REGION_H;
    ctx.fillStyle = region.tint;
    ctx.fillRect(MAP_X + rx * TILE, MAP_Y + ry * TILE, REGION_W * TILE, REGION_H * TILE);
    ctx.strokeStyle = 'rgba(255,215,94,0.28)';
    ctx.strokeRect(MAP_X + rx * TILE + 0.5, MAP_Y + ry * TILE + 0.5, REGION_W * TILE - 1, REGION_H * TILE - 1);
  }
  ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const seen = game.explored[idx(x, y)];
      const near = Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) <= sight;
      const glyph = game.tiles[idx(x, y)];
      // The whole pass is faintly visible so the route reads at a glance;
      // explored ground is brighter and only nearby foes are shown.
      ctx.globalAlpha = near ? 1 : seen ? 0.45 : 0.16;
      ctx.fillStyle = TILE_STYLE[glyph] || '#c8d4e4';
      ctx.fillText(glyph, MAP_X + x * TILE + TILE / 2, MAP_Y + y * TILE + TILE / 2 + 1);
    }
  }
  ctx.globalAlpha = 1;
  // Gear on the ground, then enemies in sight, then the adventurer.
  for (const g of game.gearSpots) {
    if (g.taken || !game.explored[idx(g.x, g.y)]) continue;
    ctx.fillStyle = '#12283a';
    ctx.fillRect(MAP_X + g.x * TILE + 1, MAP_Y + g.y * TILE + 1, TILE - 2, TILE - 2);
    ctx.fillStyle = '#6ee7ff';
    ctx.fillText(GEAR[g.key].glyph, MAP_X + g.x * TILE + TILE / 2, MAP_Y + g.y * TILE + TILE / 2 + 1);
  }
  for (const e of game.enemies) {
    if (e.hp <= 0) continue;
    if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) > sight) continue;
    ctx.fillStyle = e.kind === 'beast' ? '#ff3b30' : e.stun > 0 ? '#8b93a7' : '#ff7a5c';
    ctx.fillText(ENEMY_KINDS[e.kind].glyph, MAP_X + e.x * TILE + TILE / 2, MAP_Y + e.y * TILE + TILE / 2 + 1);
  }
  for (const region of REGIONS) {
    const rx = ((region.n - 1) % 3) * REGION_W;
    const ry = Math.floor((region.n - 1) / 3) * REGION_H;
    ctx.fillStyle = 'rgba(5,8,12,0.72)';
    ctx.fillRect(MAP_X + rx * TILE + 2, MAP_Y + ry * TILE + 2, (region.name.length + 2) * 8.4, 17);
    text(ctx, `${region.n} ${region.name}`, MAP_X + rx * TILE + 6, MAP_Y + ry * TILE + 4, 13, '#ffe6a0', true);
  }
  ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(MAP_X + p.x * TILE, MAP_Y + p.y * TILE, TILE, TILE);
  ctx.fillStyle = '#14100a';
  ctx.fillText('@', MAP_X + p.x * TILE + TILE / 2, MAP_Y + p.y * TILE + TILE / 2 + 1);
}

function wrap(ctx, s, size, maxWidth) {
  ctx.font = `${size}px ui-monospace, Menlo, Consolas, monospace`;
  const words = String(s).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function drawPanel(ctx, game) {
  const p = game.player;
  const region = regionAt(p.x, p.y);
  let y = MAP_Y;
  const block = (title, body, titleColor = '#ffd75e', size = 16) => {
    text(ctx, title, PANEL_X, y, 17, titleColor, true);
    y += 23;
    for (const line of wrap(ctx, body, size, PANEL_W)) { text(ctx, line, PANEL_X, y, size, '#dbe7f5'); y += size + 5; }
    y += 9;
  };

  block(`SEED ${game.seed} · TURN ${game.turn}`,
    `Region ${region.n}/9 ${region.name} · HP ${Math.max(0, p.hp)}/${p.maxHp} · Rations ${p.rations} [R] · Stones ${p.stones} [T] · Sight ${sightRadius(game)}${game.storm ? ' (storm)' : ''}`);

  const quest = QUESTS[game.questKind];
  block(`QUEST: ${quest.title.toUpperCase()}`, game.questDone
    ? 'Done. Now get back alive to < in Region 1 Pinefoot. The pass has changed behind you.'
    : `${quest.verb} (Region ${game.questRegion})`, '#7fd4f2');

  block('CLUE', game.clueRead ? game.clue : 'Unread. A cairn ? in Region 2 (Goat Steps) holds a true clue. Press E on it.', '#b48ce8');

  const packLines = p.pack.length
    ? p.pack.map((key, i) => `${i + 1}. ${GEAR[key].glyph} ${GEAR[key].name} — ${GEAR[key].blurb}`).join('\n')
    : 'Empty. Gear lies in Regions 1-6; walk onto it and press G.';
  text(ctx, `GEAR PACK ${p.pack.length}/${PACK_LIMIT} (drop with 1-3)`, PANEL_X, y, 17, '#6ee7ff', true);
  y += 23;
  for (const line of packLines.split('\n')) {
    for (const wrapped of wrap(ctx, line, 15, PANEL_W)) { text(ctx, wrapped, PANEL_X, y, 15, '#dbe7f5'); y += 20; }
  }
  y += 9;

  const advice = encounterAdvice(game);
  if (advice) {
    const wrapped = [
      ...advice.lines.flatMap((line) => wrap(ctx, line, 14, PANEL_W)),
      ...advice.options.flatMap((line) => wrap(ctx, line, 14, PANEL_W)),
    ];
    ctx.fillStyle = 'rgba(255,90,60,0.14)';
    ctx.fillRect(PANEL_X - 6, y - 4, PANEL_W + 12, 32 + wrapped.length * 19);
    text(ctx, 'ENCOUNTER — CHOOSE', PANEL_X, y, 17, '#ff9d5c', true);
    y += 24;
    wrapped.forEach((line, i) => {
      text(ctx, line, PANEL_X, y, 14, i < advice.lines.length ? '#ffd9c9' : '#dbe7f5');
      y += 19;
    });
    y += 8;
  }

  if (y < VIEW_H - 170) {
    block('KEYS', 'Arrows/WASD move+bump · . wait · G take · E use · T stone · Shift+B bell · R eat', '#9fb3c8', 14);
  }
}

function drawLog(ctx, game) {
  const y0 = MAP_Y + ROWS * TILE + 12;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(MAP_X, y0, COLS * TILE, VIEW_H - y0 - 10);
  const lines = game.log.slice(-4);
  lines.forEach((line, i) => {
    const wrapped = wrap(ctx, line, 15, COLS * TILE - 16);
    text(ctx, wrapped[0] + (wrapped.length > 1 ? ' …' : ''), MAP_X + 8, y0 + 7 + i * 21, 15, i === lines.length - 1 ? '#ffe9a8' : '#a9bcd2');
  });
  text(ctx, '@ you · w wolf · g goat · W wraith · B beast · ~ ice · ^ scree · % curse mist · : trail · A avalanche · = meltwater · < home', MAP_X + 8, VIEW_H - 58, 14, '#8fa6bd');
  text(ctx, 'Credits: original ASCII glyphs drawn in code; no external asset pack used. Font: system monospace.', MAP_X + 8, VIEW_H - 36, 14, '#7c8da3');
}

function drawOutcome(ctx, game) {
  const won = game.phase === 'won';
  ctx.fillStyle = 'rgba(4,6,10,0.72)';
  ctx.fillRect(120, 170, 640, 330);
  ctx.strokeStyle = won ? '#ffd75e' : '#ff5e7a';
  ctx.lineWidth = 3;
  ctx.strokeRect(120, 170, 640, 330);
  text(ctx, won ? 'YOU CAME BACK DOWN' : 'THE MOUNTAIN KEEPS YOU', 440, 205, 38, won ? '#ffd75e' : '#ff8fa3', true, 'center');
  const lines = [
    won ? 'Quest complete, and the return journey survived.' : 'Death ends the run. Permadeath — no reload, no second life.',
    `Outcome: ${game.outcome ? game.outcome.cause : ''}`,
    `Seed ${game.seed} · Quest: ${QUESTS[game.questKind].title} · Turns ${game.turn} · Foes felled ${game.kills}`,
    `Gear carried: ${game.player.pack.map((k) => GEAR[k].name).join(', ') || 'none'}`,
    'Press N for a new seed, or reload with ?seed=<number>.',
  ];
  lines.forEach((line, i) => text(ctx, line, 440, 275 + i * 34, 18, '#dbe7f5', i === 0, 'center'));
}
