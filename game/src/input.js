// Keyboard and mouse: click a root tile to drop it in the cauldron,
// Enter brews, R reshuffles the shelf, H shows the how-to-play panel.
import { brew, pickTile, reshuffle } from './cauldron.js';

export const ACTION_BREW = 'brew';
export const ACTION_RESHUFFLE = 'reshuffle';
export const ACTION_HELP = 'help';

/** Wire the page's clicks and keys to the game. `hooks` supplies the actions. */
export function createInput(game, hooks) {
  function onTile(tileId) {
    pickTile(game, tileId);
    hooks.onChange();
  }
  function onBrew() {
    brew(game);
    hooks.onChange();
  }
  function onReshuffle() {
    reshuffle(game);
    hooks.onChange();
  }
  function onHelp() {
    hooks.onHelp();
  }
  function onStart() {
    hooks.onStart();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'tile') onTile(target.dataset.tile);
    else if (action === ACTION_BREW) onBrew();
    else if (action === ACTION_RESHUFFLE) onReshuffle();
    else if (action === ACTION_HELP) onHelp();
    else if (action === 'start' || action === 'again') onStart();
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      onBrew();
    } else if (key === 'r') {
      onReshuffle();
    } else if (key === 'h') {
      onHelp();
    } else if (key >= '1' && key <= '9') {
      const tile = game.tiles[Number(key) - 1];
      if (tile) onTile(tile.id);
    } else if (key === '0' || key === 'a' || key === 'b') {
      const index = key === '0' ? 9 : key === 'a' ? 10 : 11;
      const tile = game.tiles[index];
      if (tile) onTile(tile.id);
    }
  });

  return { onTile, onBrew, onReshuffle, onHelp, onStart };
}
