// The shelf: deals root tiles so the player always has real words to find,
// and refills the shelf after every brew without ever stranding the player.
import { HAND_SIZE } from './config.js';
import { ALL_ROOTS, COMPOUNDS, findPairs } from './words.js';
import { shuffled } from './random.js';

/** A tile on the shelf: one root word, optionally golden (worth double). */
export function makeTile(root, golden = false) {
  return { root, golden, id: `${root}-${Math.random().toString(36).slice(2, 8)}` };
}

/**
 * Deal a fresh shelf of HAND_SIZE tiles. At least three real pairs hide in it:
 * three target compounds are planted first, then decoy roots are added only
 * when they pair with nothing already on the shelf.
 */
export function dealHand(random) {
  // Plant three target compounds whose roots never repeat, so every tile is distinct.
  const targets = [];
  for (const row of shuffled(COMPOUNDS, random)) {
    if (targets.length >= 3) break;
    const taken = new Set(targets.flatMap((t) => [t[1], t[2]]));
    if (taken.has(row[1]) || taken.has(row[2])) continue;
    targets.push(row);
  }
  const roots = [];
  for (const target of targets) roots.push(target[1], target[2]);
  const decoys = shuffled(ALL_ROOTS, random);
  for (const root of decoys) {
    if (roots.length >= HAND_SIZE) break;
    if (roots.includes(root)) continue;
    const trial = [...roots, root];
    if (findPairs(trial).length > findPairs(roots).length) continue;
    roots.push(root);
  }
  // The shelf must always hold at least one pair; fall back to planted targets.
  const tiles = shuffled(roots, random).map((root) => makeTile(root));
  gildOne(tiles, random);
  return { tiles, targets: targets.map((t) => t[0]) };
}

/** Pick one tile at random and make it golden (its next brew scores double). */
export function gildOne(tiles, random) {
  const plain = tiles.filter((t) => !t.golden);
  if (plain.length === 0) return;
  plain[random.int(plain.length)].golden = true;
}

/**
 * After a brew used up roots `used`, top the shelf back up to HAND_SIZE:
 * plant one fresh target compound (its roots new to the shelf), then decoys
 * that pair with nothing on the shelf. Returns the new tiles added.
 */
export function refillHand(tiles, used, random, excludeWords = new Set()) {
  const roots = tiles.map((t) => t.root);
  // Plant one fresh target compound: its word unbrewed, its roots new to the
  // shelf, and neither root able to pair with a shelf root into a word
  // already in the recipe book.
  let fresh = null;
  for (const row of shuffled(COMPOUNDS, random)) {
    if (excludeWords.has(row[0])) continue;
    if (roots.includes(row[1]) || roots.includes(row[2])) continue;
    if (used.includes(row[1]) || used.includes(row[2])) continue;
    const withFresh = findPairs([...roots, row[1], row[2]]);
    if (withFresh.some((r) => excludeWords.has(r[0]))) continue;
    fresh = row;
    break;
  }
  const added = [];
  if (fresh) {
    for (const root of [fresh[1], fresh[2]]) {
      if (tiles.length + added.length < HAND_SIZE) added.push(makeTile(root));
    }
  }
  const decoys = shuffled(ALL_ROOTS, random);
  for (const root of decoys) {
    if (tiles.length + added.length >= HAND_SIZE) break;
    if (roots.includes(root) || added.some((t) => t.root === root)) continue;
    const trial = [...roots, ...added.map((t) => t.root), root];
    if (findPairs(trial).length > findPairs([...roots, ...added.map((t) => t.root)]).length) continue;
    added.push(makeTile(root));
  }
  if (!tiles.some((t) => t.golden) && !added.some((t) => t.golden)) gildOne(added.length ? added : tiles, random);
  return added;
}

/** How many real pairs the current shelf hides (shown as a hint, never the words). */
export function pairsOnShelf(tiles) {
  return findPairs(tiles.map((t) => t.root)).length;
}
