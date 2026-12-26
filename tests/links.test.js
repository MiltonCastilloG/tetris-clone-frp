import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  held,
  lines,
  openPage,
  playfield,
  press,
  queue,
  rows,
  score,
  startGame,
  tick,
} from './helpers/game.js';
import { removeListeners } from './helpers/listeners.js';

const $ = (selector) => document.querySelector(selector);
const byName = (name) =>
  [...document.querySelectorAll('button')].find(
    (button) =>
      (button.getAttribute('aria-label') ?? button.textContent.trim()) === name
  );
const isOffered = (name) => Boolean(byName(name)?.closest('[hidden]') === null);

// The choices in the share dialog.
const SEED = 'Copy Seed';
const CONTINUE = 'Continue Later';

let copied;
beforeEach(() => {
  copied = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(async (text) => copied.push(text)) },
  });
});

const message = () => $('.js-copy-message').textContent;
const choose = async (name) => {
  byName(name).click();
  await vi.advanceTimersByTimeAsync(0);
};
// Opens the share dialog, copies a link and closes it.
const copy = async (name) => {
  byName('Share').click();
  await choose(name);
  byName('Close').click();
  return copied.at(-1);
};
const hashOf = (link) => link.slice(link.indexOf('#'));
const view = () => ({
  playfield: playfield(),
  queue: queue(),
  held: held(),
  score: score(),
  lines: lines(),
});

// A link opens in a fresh page: without the scripts and timers of this one.
const openLink = async (hash, name) => {
  removeListeners();
  vi.clearAllTimers();
  vi.resetModules();
  await openPage(hash);
  if (name) byName(name).click();
};

const BOARD = `${'0'.repeat(170)}000J0000SS000JJJ0SS0LL00000000`.slice(0, 200);
const FIELDS = {
  v: 1,
  type: 'game',
  seed: 20261224,
  drawn: 14,
  piece: 'T',
  rotation: 1,
  dx: -2,
  dy: 5,
  queue: 'SIO',
  hold: '',
  locked: 0,
  score: 140,
  lines: 3,
  board: BOARD,
};
const gameHash = (changes = {}) =>
  `#${Object.entries({ ...FIELDS, ...changes })
    .map(([name, value]) => `${name}=${value}`)
    .join('&')}`;

describe('Copy Seed', () => {
  it('given a game at an address with query parameters, when the run is shared, then a link without them is copied and the game is paused', async () => {
    await startGame('yellow');
    window.history.replaceState(null, '', '/?embed=1#old');
    const link = await copy(SEED);
    expect(link).toMatch(/^http:\/\/localhost:\d+\/#v=1&type=run&seed=\d+$/);
    expect(message()).toBe('Link copied.');

    const before = playfield();
    tick(3);
    expect(playfield()).toEqual(before);
    press('Space');
    tick();
    expect(playfield()).not.toEqual(before);
  });

  it('given a shared run, when it is played twice, then both games start empty and bring the same pieces', async () => {
    const play = async () => {
      await openLink('#v=1&type=run&seed=20261224', 'Play this run');
      const views = [view()];
      for (let i = 0; i < 5; i += 1) {
        press('ArrowUp');
        views.push(view());
      }
      return views;
    };
    const first = await play();
    expect(first[0]).toMatchObject({ score: '0', lines: '0', held: undefined });
    expect(hashOf(await copy(SEED))).toBe('#v=1&type=run&seed=20261224');
    expect(await play()).toEqual(first);
  });

  it('given a run with a known seed, when pieces land, then the queue brings the pieces of that seed in order', async () => {
    await openLink('#v=1&type=run&seed=20261224', 'Play this run');
    const queues = [queue()];
    for (let i = 0; i < 4; i += 1) {
      press('ArrowUp');
      queues.push(queue());
    }
    expect(queues).toEqual([
      ['yellow', 'purple', 'green'],
      ['purple', 'green', 'green'],
      ['green', 'green', 'blue'],
      ['green', 'blue', 'orange'],
      ['blue', 'orange', 'purple'],
    ]);
  });

  it('given a lost game, when the share dialog opens, then the seed can still be copied but the game cannot be continued', async () => {
    await startGame('yellow');
    byName('Share').click();
    expect([isOffered(SEED), isOffered(CONTINUE)]).toEqual([true, true]);
    byName('Close').click();
    press('Space');
    press('ArrowUp', 10);
    tick();
    expect(window.alert).toHaveBeenCalledWith('You lose');
    byName('Share').click();
    expect([isOffered(SEED), isOffered(CONTINUE)]).toEqual([true, false]);
    expect(await copy(SEED)).toContain('type=run');
    expect($('.js-share-paused').hidden).toBe(true);
  });
});

describe('Continue Later', () => {
  it('given a game with a held piece and a moved, rotated one, when its link is opened, then it goes on exactly as it was, with the same pieces to come', async () => {
    await openLink('#v=1&type=run&seed=7', 'Play this run');
    press('ArrowLeft', 3);
    press('ArrowUp');
    press('KeyD');
    press('ArrowUp');
    press('KeyD');
    tick(4);
    press('KeyS');
    press('ArrowRight', 2);
    const link = await copy(CONTINUE);
    const saved = view();

    const playOn = () => {
      const views = [];
      ['KeyD', 'ArrowUp', 'KeyD', 'ArrowUp', 'ArrowUp', 'ArrowUp'].forEach(
        (code) => {
          press(code);
          tick();
          views.push(view());
        }
      );
      return views;
    };
    press('Space');
    const original = playOn();

    await openLink(hashOf(link), 'Continue game');
    expect(view()).toEqual(saved);
    expect(await copy(CONTINUE)).toBe(link);
    expect(hashOf(await copy(SEED))).toBe('#v=1&type=run&seed=7');
    press('Space');
    expect(playOn()).toEqual(original);
  });

  it('given a new game, when its link is copied, then every field is as the contract says', async () => {
    await startGame('purple', 'red', 'blue', 'green');
    expect(hashOf(await copy(CONTINUE)).replace(/seed=\d+/, 'seed=1')).toBe(
      `#v=1&type=game&seed=1&drawn=4&piece=T&rotation=0&dx=0&dy=0&queue=SLZ&hold=&locked=0&score=0&lines=0&board=${'0'.repeat(200)}`
    );
  });

  it('given a link to a game, when it is opened and copied again, then the game is shown and the link is the same', async () => {
    await openLink(gameHash(), 'Continue game');
    expect(queue()).toEqual(['red', 'lightblue', 'yellow']);
    expect([score(), lines()]).toEqual(['140', '3']);
    expect(playfield().slice(5, 8)).toEqual([
      '..p.......',
      '.pp.......',
      '..p.......',
    ]);
    expect(hashOf(await copy(CONTINUE))).toBe(gameHash());
  });

  it('given a continued game, when a piece clears a row, lands or is held, then the link counts one more piece drawn', async () => {
    const drawn = async () => /drawn=(\d+)/.exec(await copy(CONTINUE))[1];
    const board = `${'0'.repeat(190)}SSSSS00SSS`;
    await openLink(
      gameHash({ piece: 'O', rotation: 0, dx: 0, dy: 0, board }),
      'Continue game'
    );
    expect(await drawn()).toBe('14');
    press('Space');
    press('ArrowUp');
    expect(lines()).toBe('4');
    expect(await drawn()).toBe('15');
    press('Space');
    press('ArrowUp');
    expect(lines()).toBe('4');
    expect(await drawn()).toBe('16');
    press('Space');
    press('KeyD');
    expect(await drawn()).toBe('17');
  });

  it('given a piece on the ground, when the link is copied, then the piece does not settle until the game is resumed', async () => {
    await startGame('yellow', 'red');
    tick(19);
    const before = view();
    await copy(CONTINUE);
    tick(10);
    expect(view()).toEqual(before);
    press('Space');
    expect(view()).toEqual(before);
    tick();
    expect(playfield()[0]).toBe('....rr....');
  });

  it('given a paused game, when links are copied, then it stays paused', async () => {
    await startGame('yellow');
    press('Space');
    await copy(CONTINUE);
    await copy(SEED);
    tick(3);
    expect(playfield()[0]).toBe('.....yy...');
  });

  it('given a game copied with its new piece on locked cells, when the link is opened and a tick passes, then it opens and the game is lost', async () => {
    const stack = Array(8).fill('yellow');
    await startGame(...stack, 'purple', 'purple', 'orange');
    press('ArrowUp', 10);
    const link = await copy(CONTINUE);
    expect(link).toContain('&piece=J&rotation=0&dx=0&dy=0&');
    // The falling piece takes the last of these cells too.
    expect(link).toContain('&board=0000000000000TTT0000');

    await openLink(hashOf(link), 'Continue game');
    expect(window.alert).not.toHaveBeenCalled();
    tick();
    expect(window.alert).toHaveBeenCalledExactlyOnceWith('You lose');
  });
});

describe('Share dialog', () => {
  it('given a game being played, when Share is pressed, then the dialog shows the run link, selected, and says the game is paused', async () => {
    await startGame('yellow');
    byName('Share').click();
    const field = $('.js-share-link');
    expect($('.js-share-dialog').open).toBe(true);
    expect(field.value).toContain('type=run');
    expect(document.activeElement).toBe(field);
    expect(field.selectionEnd - field.selectionStart).toBe(field.value.length);
    expect($('.js-share-paused').hidden).toBe(false);
    expect([copied, message()]).toEqual([[], '']);
  });

  it.each([
    [SEED, 'type=run'],
    [CONTINUE, 'type=game'],
  ])(
    'given an open dialog, when %s is pressed, then its link is shown and copied',
    async (name, type) => {
      await startGame('yellow');
      byName('Share').click();
      await choose(name);
      expect($('.js-share-link').value).toContain(type);
      expect(copied).toEqual([$('.js-share-link').value]);
      expect(message()).toBe('Link copied.');
    }
  );

  it('given an open dialog, when game keys are pressed, then the game ignores them until it is closed and resumed', async () => {
    await startGame('purple', 'red');
    const before = view();
    byName('Share').click();
    ['Space', 'ArrowUp', 'ArrowDown', 'KeyD', 'KeyS'].forEach((code) =>
      press(code)
    );
    tick(3);
    expect(view()).toEqual(before);

    byName('Close').click();
    tick(3);
    expect(view()).toEqual(before);
    press('Space');
    tick();
    expect(view()).not.toEqual(before);
  });

  it('given a link was copied, when a dialog opens again, then it starts over with the run link and no message', async () => {
    await startGame('yellow');
    await copy(CONTINUE);
    byName('Share').click();
    expect(message()).toBe('');
    expect($('.js-share-link').value).toContain('type=run');
  });

  it.each([
    ['has no Clipboard API', undefined],
    ['refuses clipboard access', { writeText: () => Promise.reject() }],
  ])(
    'given a browser that %s, when a link is chosen, then it is copied another way, or a message says it could not be',
    async (_, clipboard) => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: clipboard,
      });
      document.execCommand = vi.fn(() => {
        copied.push(document.activeElement.value);
        return true;
      });
      await startGame('yellow');
      expect(await copy(SEED)).toContain('#v=1&type=run&seed=');
      expect(message()).toBe('Link copied.');

      document.execCommand = vi.fn(() => false);
      await copy(SEED);
      expect(message()).toBe("The link couldn't be copied.");
      delete document.execCommand;
    }
  );
});

describe('Menu', () => {
  const offered = () => [
    isOffered('Play game'),
    isOffered('Play this run'),
    isOffered('Continue game'),
    !$('.js-link-error').hidden,
  ];

  it('given no link, a run link or a game link, when the page opens, then the menu offers what the link is for, next to a new game', async () => {
    await openPage();
    expect(offered()).toEqual([true, false, false, false]);
    await openLink('#v=1&type=run&seed=0');
    expect(offered()).toEqual([true, true, false, false]);
    await openLink(gameHash());
    expect(offered()).toEqual([true, false, true, false]);
  });

  it('given an opened run link, when Play game is pressed, then a new run starts', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    await openLink('#v=1&type=run&seed=5', 'Play game');
    expect(await copy(SEED)).toContain('seed=2147483648');
  });

  it('given the menu is open, when a link is opened in the same tab, then the menu offers it', async () => {
    await openPage();
    window.history.replaceState(null, '', '/#v=1&type=run&seed=5');
    window.dispatchEvent(new Event('hashchange'));
    expect(offered()).toEqual([true, true, false, false]);
  });

  it('given a game being played, when another link is opened in the same tab, then the page loads again', async () => {
    await startGame('yellow');
    const reload = vi.fn();
    vi.stubGlobal('location', { hash: '#v=1&type=run&seed=5', reload });
    window.dispatchEvent(new Event('hashchange'));
    vi.unstubAllGlobals();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('given links with the largest values allowed, when they are opened and copied again, then they work and stay the same', async () => {
    const run = '#v=1&type=run&seed=4294967295';
    await openLink(run, 'Play this run');
    expect(hashOf(await copy(SEED))).toBe(run);

    const game = gameHash({
      seed: 4294967295,
      drawn: 1000000,
      score: Number.MAX_SAFE_INTEGER,
      lines: Number.MAX_SAFE_INTEGER,
    });
    await openLink(game, 'Continue game');
    expect(hashOf(await copy(CONTINUE))).toBe(game);
  });

  // Its cells are where a piece appears, turned or not, and next to it.
  const blocked = {
    rotation: 0,
    dx: 0,
    dy: 0,
    board: '0000I00000'.repeat(4) + '0'.repeat(160),
  };
  it.each([
    ['nothing known', '#hello'],
    ['another version', '#v=2&type=run&seed=5'],
    ['no seed', '#v=1&type=run'],
    ['a seed too big', '#v=1&type=run&seed=4294967296'],
    ['a seed that is not whole', '#v=1&type=run&seed=1.5'],
    ['a field too many', '#v=1&type=run&seed=5&seed=6'],
    ['fields out of order', '#type=run&v=1&seed=5'],
    ['a cut board', gameHash().slice(0, -1)],
    ['a long board', `${gameHash()}0`],
    ['an unknown piece', gameHash({ piece: 'X' })],
    ['no fourth rotation', gameHash({ rotation: 4 })],
    ['a short queue', gameHash({ queue: 'SI' })],
    ['too few drawn', gameHash({ drawn: 3 })],
    ['too many drawn', gameHash({ drawn: 1000001 })],
    ['a negative score', gameHash({ score: -1 })],
    ['hold locked without a piece', gameHash({ locked: 1 })],
    ['a piece outside the board', gameHash({ dx: -4 })],
    ['a piece below the board', gameHash({ dy: 18 })],
    ['a piece inside locked cells', gameHash({ dx: 0, dy: 16 })],
    ['a turned piece on locked cells', gameHash({ ...blocked, rotation: 1 })],
    ['a piece moved right on locked cells', gameHash({ ...blocked, dx: 1 })],
    ['a piece moved down on locked cells', gameHash({ ...blocked, dy: 1 })],
    ['a game seed too big', gameHash({ seed: 4294967296 })],
    ['a score too big', gameHash({ score: 2 ** 53 })],
    ['too many lines', gameHash({ lines: 2 ** 53 })],
    ['a full row', gameHash({ board: '0'.repeat(190) + 'I'.repeat(10) })],
  ])(
    'given a link with %s, when it is opened, then the menu says so and a new game can still start',
    async (_, hash) => {
      await openPage(hash);
      expect(offered()).toEqual([true, false, false, true]);
      expect($('.js-link-error').textContent.trim()).toBe(
        "This link can't be opened."
      );
      byName('Play game').click();
      expect(playfield()).not.toEqual(rows());
    }
  );
});
