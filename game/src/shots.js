// The screenshot scenes behind ?shot=howto|brew|fizzle|win. Each one plays the
// real rules forward from a fresh game with a fixed seed, steered by a simple
// autopilot that always picks a real pair (or, for the fizzle scene, one wrong
// pair on purpose), so every frame is what a short game really looks like and
// the same seed always gives the same frame.
import { brew, pickTile, startGame } from './cauldron.js';
import { findPairs } from './words.js';

/** One real pair from the shelf, as tile objects, or null when the shelf hides none. */
function aRealPair(game) {
  const pairs = findPairs(game.tiles.map((t) => t.root));
  if (pairs.length === 0) return null;
  const row = pairs[0];
  const first = game.tiles.find((t) => t.root === row[1]);
  const second = game.tiles.find((t) => t.root === row[2]);
  return first && second ? [first, second] : null;
}

/** One pair that brews nothing, as tile objects, or null when every pair is real. */
function aWrongPair(game) {
  for (const first of game.tiles) {
    for (const second of game.tiles) {
      if (first.id === second.id) continue;
      if (!findPairs([first.root, second.root]).length) return [first, second];
    }
  }
  return null;
}

/** Brew `count` real pairs in a row (the autopilot always finds one). */
function brewMany(game, count) {
  for (let i = 0; i < count; i += 1) {
    const pair = aRealPair(game);
    if (!pair) return false;
    pickTile(game, pair[0].id);
    pickTile(game, pair[1].id);
    if (brew(game) !== 'brewed') return false;
  }
  return true;
}

/**
 * Set `game` to the named scene and return the best score to show.
 * howto: the title screen with the rules. brew: mid-game, four words brewed
 * and a fifth pair waiting in the cauldron. fizzle: a wrong pair just fizzled.
 * win: the recipe book full, all twelve words brewed.
 */
export function stageShot(name, game) {
  if (name === 'howto') return { best: 0 };
  startGame(game);
  if (name === 'fizzle') {
    brewMany(game, 2);
    const wrong = aWrongPair(game);
    if (wrong) {
      pickTile(game, wrong[0].id);
      pickTile(game, wrong[1].id);
      brew(game);
    }
    game.timeLeft = 131;
    return { best: game.score };
  }
  if (name === 'win') {
    brewMany(game, 12);
    return { best: game.score };
  }
  // brew: four words in the book, a fifth pair sitting in the cauldron.
  brewMany(game, 4);
  const pair = aRealPair(game);
  if (pair) {
    pickTile(game, pair[0].id);
    pickTile(game, pair[1].id);
  }
  game.timeLeft = 142;
  return { best: game.score };
}
