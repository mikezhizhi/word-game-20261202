// Boot and the one loop: the cauldron clock ticks once a second, every click
// or key repaints at once, and the best score lives in local storage.
// ?seed=N fixes the deal. ?shot=howto|brew|fizzle|win (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createGame, startGame, tickClock } from './cauldron.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const game = createGame(createRandom(seed));
const renderer = createRenderer(root);
let showHelp = false;
let lastScreen = game.screen;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

function render() {
  if ((game.screen === 'win' || game.screen === 'over') && lastScreen === 'play') {
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
  }
  lastScreen = game.screen;
  renderer.draw(game, best, showHelp);
}

createInput(game, {
  onChange: render,
  onHelp: () => {
    showHelp = !showHelp;
    render();
  },
  onStart: () => {
    startGame(game);
    showHelp = false;
    render();
  },
});

function runShot(name) {
  const scene = stageShot(name, game);
  best = Math.max(best, scene.best);
  let painted = 0;
  function paint() {
    renderer.draw(game, best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  render();
  window.setInterval(() => {
    if (game.screen === 'play') {
      // One second of the brew clock, then repaint (the timer is the only
      // thing that moves without the player touching anything).
      tickClock(game);
      render();
    }
  }, 1000);
}
