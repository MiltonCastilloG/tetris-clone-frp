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

const SHARE = 'Share this run';
const CONTINUE = 'Continue later';

let copied;
beforeEach(() => {
  copied = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(async (text) => copied.push(text)) },
  });
});

const copy = async (name) => {
  byName(name).click();
  await vi.advanceTimersByTimeAsync(0);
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

describe('Share this run', () => {
  it('copies a link without query parameters and pauses', async () => {
    await startGame('yellow');
    window.history.replaceState(null, '', '/?embed=1#old');
    const link = await copy(SHARE);
    expect(link).toMatch(/^http:\/\/localhost:\d+\/#v=1&type=run&seed=\d+$/);
    expect($('.js-copy-message').textContent).toBe('Link copied. Game paused.');

    const before = playfield();
    tick(3);
    expect(playfield()).toEqual(before);
    press('Space');
    tick();
    expect(playfield()).not.toEqual(before);
  });

  it('opens a new game with the same pieces, every time', async () => {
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
    expect(hashOf(await copy(SHARE))).toBe('#v=1&type=run&seed=20261224');
    expect(await play()).toEqual(first);
  });

  it('is still there after losing, unlike continuing', async () => {
    await startGame('yellow');
    expect([isOffered(SHARE), isOffered(CONTINUE)]).toEqual([true, true]);
    press('ArrowUp', 10);
    tick();
    expect(window.alert).toHaveBeenCalledWith('You lose');
    expect([isOffered(SHARE), isOffered(CONTINUE)]).toEqual([true, false]);
    expect(await copy(SHARE)).toContain('type=run');
    expect($('.js-copy-message').textContent).toBe('Link copied.');
  });
});

describe('Continue later', () => {
  it('goes on exactly as it was, with the same pieces to come', async () => {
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
    expect(hashOf(await copy(SHARE))).toBe('#v=1&type=run&seed=7');
    press('Space');
    expect(playOn()).toEqual(original);
  });

  it('writes a new game as the contract says', async () => {
    await startGame('purple', 'red', 'blue', 'green');
    expect(hashOf(await copy(CONTINUE)).replace(/seed=\d+/, 'seed=1')).toBe(
      `#v=1&type=game&seed=1&drawn=4&piece=T&rotation=0&dx=0&dy=0&queue=SLZ&hold=&locked=0&score=0&lines=0&board=${'0'.repeat(200)}`
    );
  });

  it('reads and writes the same game', async () => {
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

  it('keeps a piece paused while it touches the ground', async () => {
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

  it('stays paused when the game already was', async () => {
    await startGame('yellow');
    press('Space');
    await copy(CONTINUE);
    await copy(SHARE);
    tick(3);
    expect(playfield()[0]).toBe('.....yy...');
  });

  it('opens a game copied when the new piece has no room', async () => {
    await startGame('yellow');
    press('ArrowUp', 10);
    const link = await copy(CONTINUE);
    await openLink(hashOf(link), 'Continue game');
    expect(window.alert).not.toHaveBeenCalled();
    tick();
    expect(window.alert).toHaveBeenCalledExactlyOnceWith('You lose');
  });
});

describe('Copying', () => {
  it('works without the Clipboard API', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    document.execCommand = vi.fn(() => {
      copied.push(document.activeElement.value);
      return true;
    });
    await startGame('yellow');
    expect(await copy(SHARE)).toContain('#v=1&type=run&seed=');
    expect($('.js-copy-message').textContent).toContain('Link copied.');
    expect($('textarea')).toBeNull();

    document.execCommand = vi.fn(() => false);
    await copy(SHARE);
    expect($('.js-copy-message').textContent).toBe(
      "The link couldn't be copied."
    );
    delete document.execCommand;
  });
});

describe('Menu', () => {
  const offered = () => [
    isOffered('Play game'),
    isOffered('Play this run'),
    isOffered('Continue game'),
    !$('.js-link-error').hidden,
  ];

  it('offers what the link is for, next to a new game', async () => {
    await openPage();
    expect(offered()).toEqual([true, false, false, false]);
    await openLink('#v=1&type=run&seed=0');
    expect(offered()).toEqual([true, true, false, false]);
    await openLink(gameHash());
    expect(offered()).toEqual([true, false, true, false]);
  });

  it('starts a new run with Play game, whatever the link', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    await openLink('#v=1&type=run&seed=5', 'Play game');
    expect(await copy(SHARE)).toContain('seed=2147483648');
  });

  it('follows a link opened in the same tab', async () => {
    await openPage();
    window.history.replaceState(null, '', '/#v=1&type=run&seed=5');
    window.dispatchEvent(new Event('hashchange'));
    expect(offered()).toEqual([true, true, false, false]);
  });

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
    ['a full row', gameHash({ board: '0'.repeat(190) + 'I'.repeat(10) })],
  ])('refuses a link with %s', async (_, hash) => {
    await openPage(hash);
    expect(offered()).toEqual([true, false, false, true]);
    expect($('.js-link-error').textContent.trim()).toBe(
      "This link can't be opened."
    );
    byName('Play game').click();
    expect(playfield()).not.toEqual(rows());
  });
});
