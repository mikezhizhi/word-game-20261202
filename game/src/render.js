// The renderer: paints every screen as plain DOM — big readable root tiles,
// the cauldron with its two slots, the recipe book, and the feedback banner.
// No canvas: the words themselves are the picture, and they stay sharp when shrunk.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, pickedTiles, shelfPairs, shelfTiles } from './cauldron.js';
import { TARGET_BREWS } from './config.js';

const KEY_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'A', 'B'];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(root) {
  const hud = root.querySelector('#hud');
  const board = root.querySelector('#board');
  const help = root.querySelector('#help');

  function drawHud(game, best) {
    hud.innerHTML = '';
    const stats = [
      ['SCORE', String(game.score)],
      ['COMBO', game.combo > 1 ? `×${game.combo}` : '—'],
      ['SPARKS', '✦'.repeat(game.sparks) + '✧'.repeat(Math.max(0, 5 - game.sparks))],
      ['TIME', formatTime(game.timeLeft)],
      ['BEST', String(best)],
    ];
    for (const [label, value] of stats) {
      const cell = el('div', 'stat');
      cell.append(el('div', 'stat-label', label), el('div', 'stat-value', value));
      hud.append(cell);
    }
  }

  function drawShelf(game) {
    const wrap = el('div', 'shelf');
    wrap.append(el('div', 'section-title', `ROOT SHELF — ${shelfPairs(game)} real pair${shelfPairs(game) === 1 ? '' : 's'} hiding here`));
    const grid = el('div', 'tiles');
    shelfTiles(game).forEach((tile, index) => {
      const picked = game.picks.includes(tile.id);
      const btn = el('button', `tile${tile.golden ? ' golden' : ''}${picked ? ' picked' : ''}`, tile.root);
      btn.dataset.action = 'tile';
      btn.dataset.tile = tile.id;
      btn.append(el('span', 'tile-key', KEY_LABELS[index] ?? ''));
      if (tile.golden) btn.append(el('span', 'tile-gold', '★ ×2'));
      grid.append(btn);
    });
    wrap.append(grid);
    const row = el('div', 'shelf-actions');
    const reshuffle = el('button', 'btn small', `RESHUFFLE  (R) — ${game.reshuffles} left`);
    reshuffle.dataset.action = 'reshuffle';
    reshuffle.disabled = game.reshuffles <= 0;
    row.append(reshuffle);
    wrap.append(row);
    return wrap;
  }

  function drawCauldron(game) {
    const wrap = el('div', 'cauldron');
    wrap.append(el('div', 'section-title', 'THE CAULDRON'));
    const pot = el('div', 'pot');
    const picks = pickedTiles(game);
    for (let slot = 0; slot < 2; slot += 1) {
      const tile = picks[slot];
      const chip = el('button', `slot${tile ? ' filled' : ''}`, tile ? tile.root : '＋ pick a root');
      chip.dataset.action = 'tile';
      if (tile) chip.dataset.tile = tile.id;
      pot.append(chip);
      if (slot === 0) pot.append(el('div', 'plus', '+'));
    }
    wrap.append(pot);
    const brew = el('button', 'btn brew', 'BREW IT!  (Enter)');
    brew.dataset.action = 'brew';
    brew.disabled = game.picks.length !== 2;
    wrap.append(brew);
    if (game.lastBrew) {
      const big = el('div', 'last-brew');
      big.append(
        el('div', 'last-brew-word', game.lastBrew.word),
        el('div', 'last-brew-gloss', `${game.lastBrew.gloss} — +${game.lastBrew.points} points${game.lastBrew.golden ? ' ★ golden ×2' : ''}`),
      );
      wrap.append(big);
    }
    return wrap;
  }

  function drawBook(game) {
    const wrap = el('div', 'book');
    wrap.append(el('div', 'section-title', `RECIPE BOOK — ${game.brews} / ${TARGET_BREWS} brewed`));
    const list = el('ol', 'recipes');
    for (let i = 0; i < TARGET_BREWS; i += 1) {
      const row = game.brewed[i];
      const item = el('li', `recipe${row ? ' done' : ''}`);
      if (row) {
        item.append(el('span', 'recipe-word', row[0]));
        item.append(el('span', 'recipe-gloss', row[3]));
      } else {
        item.append(el('span', 'recipe-word empty', '· · ·'));
        item.append(el('span', 'recipe-gloss', 'an unbrewed word waits here'));
      }
      list.append(item);
    }
    wrap.append(list);
    return wrap;
  }

  function drawMessage(game) {
    const banner = el('div', `message ${game.message.kind}`, game.message.text);
    return banner;
  }

  function drawTitle(game, best) {
    board.innerHTML = '';
    const card = el('div', 'title-card');
    card.append(el('div', 'game-title', 'WORDBREW'));
    card.append(el('div', 'game-sub', 'The Compound Cauldron'));
    card.append(el('p', 'pitch', 'Two little words go into the pot. One real word comes out — if you pick the right pair.'));
    const rules = el('ol', 'rules');
    const steps = [
      'Pick TWO root tiles from the shelf — SUN, FIRE, BALL, CAKE…',
      'Press BREW. If the pair makes a real compound word (SUN + FLOWER = SUNFLOWER), it bubbles up into your Recipe Book and scores.',
      'A pair that makes no word FIZZLES: your combo breaks and a spark goes out. Lose all 5 sparks, or let the 3:00 clock run out, and the cauldron goes cold.',
      'Brew 12 words to fill the Recipe Book and win. Golden ★ roots score double. Streaks build a combo bonus.',
    ];
    for (const step of steps) rules.append(el('li', null, step));
    card.append(rules);
    const controls = el('p', 'controls', 'Mouse: click tiles, then BREW · Keys: 1–9, 0, A, B pick tiles · Enter brews · R reshuffles · H help');
    card.append(controls);
    const start = el('button', 'btn start', 'START BREWING');
    start.dataset.action = 'start';
    card.append(start);
    if (best > 0) card.append(el('p', 'best-line', `Best score so far: ${best}`));
    board.append(card);
  }

  function drawEnd(game, best, won) {
    board.innerHTML = '';
    const card = el('div', 'title-card');
    card.append(el('div', 'game-title', won ? 'THE BOOK IS FULL!' : 'THE CAULDRON WENT COLD'));
    card.append(el('p', 'pitch', won
      ? `You brewed all ${TARGET_BREWS} words! The Recipe Book is complete.`
      : game.timeLeft <= 0
        ? 'The brew clock ran out before the book was full.'
        : 'Every spark went out — too many fizzles.'));
    const stats = el('div', 'end-stats');
    stats.append(
      el('div', 'end-stat', `Score: ${game.score}`),
      el('div', 'end-stat', `Words brewed: ${game.brews} / ${TARGET_BREWS}`),
      el('div', 'end-stat', `Best combo: ×${game.bestCombo}`),
      el('div', 'end-stat', `Best score: ${best}`),
    );
    card.append(stats);
    if (game.brewed.length > 0) {
      const words = el('p', 'end-words', `Your words: ${game.brewed.map((r) => r[0]).join(' · ')}`);
      card.append(words);
    }
    const again = el('button', 'btn start', 'BREW AGAIN');
    again.dataset.action = 'again';
    card.append(again);
    board.append(card);
  }

  function drawPlay(game) {
    board.innerHTML = '';
    const layout = el('div', 'play-layout');
    const left = el('div', 'play-left');
    left.append(drawCauldron(game), drawMessage(game), drawShelf(game));
    layout.append(left, drawBook(game));
    board.append(layout);
  }

  function draw(game, best, showHelp) {
    drawHud(game, best);
    if (game.screen === SCREEN_TITLE) drawTitle(game, best);
    else if (game.screen === SCREEN_WIN) drawEnd(game, best, true);
    else if (game.screen === SCREEN_OVER) drawEnd(game, best, false);
    else drawPlay(game);
    help.classList.toggle('open', showHelp);
  }

  return { draw };
}
