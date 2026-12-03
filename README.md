# Wordbrew — The Compound Cauldron

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mikezhizhi/word-game-20261202/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mikezhizhi/word-game-20261202/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete, original word game for the [make.fun Build a Word Game People Want to Play bounty](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01). It runs offline in a desktop browser from static files — no build step, no network requests.

## Play

Two little words go into the pot. One real word comes out — if you pick the right pair. **Brew 12 compound words to fill the Recipe Book and win**, before the 3:00 clock runs out or all 5 sparks go cold.

- **The twist:** every compound word is two small words stuck together — SUN + FLOWER = SUNFLOWER. Your cauldron only accepts real ones, from a book of 180+ compounds, each with a one-line meaning it shows when brewed.
- **Real pairs always hide on the shelf:** every deal plants three true pairs among the decoys, and every refill plants a fresh one — you are never stranded with nothing to brew, but the decoys will tempt you.
- **Fizzles cost you:** a pair that makes no word breaks your combo and burns a spark. Five fizzles and the cauldron goes cold.
- **Golden ★ roots score double**, and unbroken streaks build a combo bonus. **R** reshuffles the shelf (3 per game).
- **Keyboard + mouse:** click tiles, then BREW · `1–9, 0, A, B` pick tiles · `Enter` brews · `R` reshuffles · `H` shows how to play.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

## Layout

- `game/` — the playable game (plain HTML + ES modules, no libraries)
  - `game/src/words.js` — the compound-word book: 180+ words, their two roots, one-line meanings
  - `game/src/deck.js` — the shelf: deals and refills that always hide real pairs
  - `game/src/cauldron.js` — the game state: picks, brewing, fizzles, score, sparks, clock, recipe book
  - `game/src/render.js` — every screen as DOM: title, play, win, game over
  - `game/src/input.js` — mouse + keyboard controls
  - `game/src/shots.js` — the four staged screenshot scenes (how-to, brewing, fizzle, win)
  - `game/src/random.js` — seeded randomness, so a scene replays exactly
  - `game/src/config.js` — tuning: hand size, sparks, clock, scoring
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — four real renders of the game in a browser
