// The cauldron: the whole game state — shelf, picks, score, sparks, clock,
// recipe book — and the one verb that matters, brew().
import {
  COMBO_BONUS, GOLDEN_MULTIPLIER, HAND_SIZE, POINTS_PER_LETTER,
  RESHUFFLES, START_SPARKS, TARGET_BREWS, TIME_LIMIT_SECONDS,
} from './config.js';
import { dealHand, pairsOnShelf, refillHand } from './deck.js';
import { lookupPair } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** A fresh game, dealt from `random`. */
export function createGame(random) {
  const dealt = dealHand(random);
  return {
    random,
    screen: SCREEN_TITLE,
    tiles: dealt.tiles,
    picks: [], // tile ids dropped into the cauldron, in order
    score: 0,
    combo: 0,
    bestCombo: 0,
    sparks: START_SPARKS,
    timeLeft: TIME_LIMIT_SECONDS,
    brewed: [], // compound rows, in brew order
    brewedWords: new Set(),
    reshuffles: RESHUFFLES,
    message: { kind: 'hint', text: 'Pick two roots from the shelf, then BREW.' },
    lastBrew: null, // {word, points, golden} shown big over the cauldron
    fizzles: 0,
    brews: 0,
  };
}

/** Start (or restart) play: fresh shelf, full sparks, full clock. */
export function startGame(game) {
  const dealt = dealHand(game.random);
  game.screen = SCREEN_PLAY;
  game.tiles = dealt.tiles;
  game.picks = [];
  game.score = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.sparks = START_SPARKS;
  game.timeLeft = TIME_LIMIT_SECONDS;
  game.brewed = [];
  game.brewedWords = new Set();
  game.reshuffles = RESHUFFLES;
  game.fizzles = 0;
  game.brews = 0;
  game.lastBrew = null;
  game.message = { kind: 'hint', text: 'Pick two roots from the shelf, then BREW.' };
}

/** Drop a shelf tile into the cauldron (or lift it back out when picked twice). */
export function pickTile(game, tileId) {
  if (game.screen !== SCREEN_PLAY) return;
  const at = game.picks.indexOf(tileId);
  if (at !== -1) {
    game.picks.splice(at, 1);
    return;
  }
  if (game.picks.length >= 2) return;
  game.picks.push(tileId);
  game.lastBrew = null;
}

/** The tile objects currently in the cauldron, in pick order. */
export function pickedTiles(game) {
  return game.picks.map((id) => game.tiles.find((t) => t.id === id)).filter(Boolean);
}

/**
 * Brew the two roots in the cauldron. A real compound word scores and joins
 * the recipe book; anything else fizzles, breaks the combo and costs a spark.
 * Returns 'brewed' | 'fizzled' | 'idle'.
 */
export function brew(game) {
  if (game.screen !== SCREEN_PLAY || game.picks.length !== 2) return 'idle';
  const [first, second] = pickedTiles(game);
  const row = lookupPair(first.root, second.root);
  game.picks = [];
  if (!row) {
    game.combo = 0;
    game.sparks -= 1;
    game.fizzles += 1;
    game.lastBrew = null;
    game.message = {
      kind: 'fizzle',
      text: `FIZZLE! ${first.root} + ${second.root} is not a word — a spark goes out.`,
    };
    if (game.sparks <= 0) {
      game.screen = SCREEN_OVER;
      game.message = { kind: 'fizzle', text: 'The cauldron has gone cold.' };
    }
    return 'fizzled';
  }
  const golden = first.golden || second.golden;
  let points = row[0].length * POINTS_PER_LETTER + game.combo * COMBO_BONUS;
  if (golden) points *= GOLDEN_MULTIPLIER;
  game.score += points;
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  game.brews += 1;
  game.brewed.push(row);
  game.brewedWords.add(row[0]);
  game.lastBrew = { word: row[0], points, golden, gloss: row[3] };
  game.message = {
    kind: 'brewed',
    text: `BREWED! ${row[0]} — ${row[3]}. +${points} points${golden ? ' (golden ×2!)' : ''}${game.combo > 1 ? ` Combo ×${game.combo}!` : ''}`,
  };
  const used = [first.root, second.root];
  game.tiles = game.tiles.filter((t) => t.id !== first.id && t.id !== second.id);
  const added = refillHand(game.tiles, used, game.random, game.brewedWords);
  game.tiles.push(...added);
  if (game.brews >= TARGET_BREWS) game.screen = SCREEN_WIN;
  return 'brewed';
}

/** Swap the whole shelf for a fresh deal (limited uses per game). */
export function reshuffle(game) {
  if (game.screen !== SCREEN_PLAY || game.reshuffles <= 0) return false;
  const dealt = dealHand(game.random);
  game.tiles = dealt.tiles;
  game.picks = [];
  game.reshuffles -= 1;
  game.message = { kind: 'hint', text: `Fresh roots on the shelf — ${game.reshuffles} reshuffle${game.reshuffles === 1 ? '' : 's'} left.` };
  return true;
}

/** One second of the brew clock; running out ends the game. */
export function tickClock(game) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft -= 1;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = SCREEN_OVER;
    game.message = { kind: 'fizzle', text: 'Time is up — the brew clock ran out.' };
  }
}

/** How many real pairs the shelf hides right now (the hint counter). */
export function shelfPairs(game) {
  return pairsOnShelf(game.tiles);
}

/** Shelf tiles in display order (HAND_SIZE at most, golden first is not forced). */
export function shelfTiles(game) {
  return game.tiles.slice(0, HAND_SIZE);
}
