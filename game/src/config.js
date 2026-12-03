// Wordbrew tuning: one small game, one clear goal — brew compound words in the cauldron.
export const HAND_SIZE = 12; // root tiles on the shelf
export const TARGET_BREWS = 12; // brews that fill the recipe book and win the game
export const START_SPARKS = 5; // fizzles allowed before the cauldron goes cold
export const TIME_LIMIT_SECONDS = 180; // the brew clock; running out ends the game
export const RESHUFFLES = 3; // fresh shelves per game
export const POINTS_PER_LETTER = 10; // base points for a brewed word
export const COMBO_BONUS = 25; // extra points per brew in an unbroken streak
export const GOLDEN_MULTIPLIER = 2; // a golden root doubles its brew
export const BEST_KEY = 'wordbrew-best';
export const STEP = 1 / 60;
