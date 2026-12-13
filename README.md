[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/FOX0740/makefun-mountain-calls-1213/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/FOX0740/makefun-mountain-calls-1213/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>

# When the Mountain Calls — an ASCII Roguelike

A seeded mountain pass of nine connected regions, one `@` adventurer, and
exactly one quest per seed: recover the Sun Relic, break the curse, or drive
out the Beast. A cairn in Region 2 holds a **true clue**. Gear found in the
pass gates its dangers — but your pack holds only **3 pieces**, so what you
carry (and what you leave behind) is the decision. Finish the quest and the
pass changes behind you: avalanche boulders bury the trail, ice melts to
meltwater, a storm cuts your sight, and wolves descend. Get back to `<` in
Pinefoot alive. Death ends the run — permadeath, with the outcome shown.

## How to play

Serve the game folder and open it in a desktop browser (no network needed):

```sh
node serve.ts          # http://localhost:8080
# or any static server pointed at game/
```

Add `?seed=<number>` for a specific pass; the same seed always builds the
same regions, quest, clue and gear placement.

| Key | Action |
|---|---|
| Arrows / WASD / HJKL (+ YUBN diagonals) | Move; bump a foe to fight it |
| `.` or Space | Wait a turn |
| `G` | Take gear underfoot (pack holds 3; `1`–`3` drops a piece) |
| `E` | Read the clue cairn / ring the curse apart at `X` |
| `T` | Throw a stone to lure the nearest foe away |
| `Shift+B` | Ring the Storm Bell: stuns wraiths, draws wolves |
| `Shift+L` | Toggle the Ember Lantern (+3 sight, wraiths hunt it) |
| `R` | Eat a ration (+8 HP) |
| `Shift+N` | New seed |

Clicking a neighbouring tile also steps that way.

**Gear gates danger:** Crampons cross glass ice `~`, a Rope crosses loose
scree `^`, the Storm Bell parts curse mist `%` — and each piece also changes
a fight (axe damage, salt keeps wolves off, the lantern trades sight for
attention). Ordinary encounters are choices, not dice: lure a wolf with a
stone, stun a wraith with the bell at the cost of calling wolves, sidestep a
goat's telegraphed charge, or let scree and ice hurt your pursuers.

**Credits:** original ASCII glyphs drawn in code; no external asset pack
used. Font: system monospace. An original roguelike, not a fork or port.

## Layout

- `game/` — the static browser game (`index.html` + `src/` modules split by
  job: `config`, `random`, `world`, `render`, `shots`, `main`)
- `screenshots/` — four real renders (`?shot=cover|encounter|return|end`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — make.fun's game library, unchanged
