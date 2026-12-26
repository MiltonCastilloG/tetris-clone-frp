import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import {
  CLOCK_TICK_MS,
  HORIZONTAL_DIMENSIONS,
  VERTICAL_DIMENSIONS,
} from '../../public/assets/js/config/settings.js';
import { TETROMINO_COLORS } from '../../public/assets/js/lib/tetrominoes.js';

const page = readFileSync('public/index.html', 'utf8');
const $ = (selector) => document.querySelector(selector);

// lightblue is "c" for cyan, so it differs from blue.
const INITIALS = {
  yellow: 'y',
  lightblue: 'c',
  orange: 'o',
  blue: 'b',
  red: 'r',
  purple: 'p',
  green: 'g',
};

/** A whole playfield as text: empty except for the given bottom rows. */
export const rows = (...bottom) => [
  ...Array(VERTICAL_DIMENSIONS - bottom.length).fill(
    '.'.repeat(HORIZONTAL_DIMENSIONS)
  ),
  ...bottom,
];

const SEQUENCE_MODULE = '../../public/assets/js/game-logic/piece-sequence.js';

// Colors come out in this order, then start again, whatever the seed.
const fixPieces = (colors) =>
  vi.doMock(SEQUENCE_MODULE, async (importOriginal) => {
    const { getSpecificTetromino } =
      await import('../../public/assets/js/game-logic/tetromino.js');
    const getTetrominoAt = (_, index) =>
      getSpecificTetromino(colors[index % colors.length]);
    return {
      ...(await importOriginal()),
      getTetrominoAt,
      getNextTetromino: ({ seed, drawn }) => getTetrominoAt(seed, drawn),
    };
  });

const drawnPieces = (selector) =>
  $(selector)
    .getContext('2d')
    .fills.filter(({ color }) => TETROMINO_COLORS.includes(color));

/** Opens the page on its menu, from a link if its "#" part is given. */
export const openPage = async (hash = '') => {
  window.history.replaceState(null, '', `/${hash}`);
  document.body.innerHTML = new DOMParser().parseFromString(
    page,
    'text/html'
  ).body.innerHTML;
  await import('../../public/assets/js/game-render/menu.js');
};

/** Opens the page and starts a game: first the falling piece, then the queue. */
export const startGame = async (...colors) => {
  fixPieces(colors);
  await openPage();
  vi.doUnmock(SEQUENCE_MODULE);
  $('.js-game-start-btn').click();
};

export const press = (code, times = 1) => {
  for (let i = 0; i < times; i += 1)
    document.dispatchEvent(
      new KeyboardEvent('keydown', { code, cancelable: true })
    );
};

export const tick = (times = 1) =>
  vi.advanceTimersByTime(CLOCK_TICK_MS * times);

const readBoard = (isWanted) => {
  const canvas = $('.js-board');
  const step = Number.parseFloat(canvas.style.width) / HORIZONTAL_DIMENSIONS;
  const cells = rows().map((row) => [...row]);
  drawnPieces('.js-board')
    .filter(isWanted)
    .forEach(({ color, x, y }) => {
      cells[Math.floor(y / step)][Math.floor(x / step)] = INITIALS[color];
    });
  return cells.map((row) => row.join(''));
};

/** Locked cells and the falling piece as drawn: 20 rows of color initials. */
export const playfield = () => readBoard(({ alpha }) => alpha === 1);

/** The ghost piece as drawn, in the same form. */
export const ghost = () => readBoard(({ alpha }) => alpha < 1);

/** Colors in the queue panel, next one first. */
export const queue = () =>
  drawnPieces('.js-upcomming-tetromino-queue')
    .filter((_, index) => index % 4 === 0)
    .map(({ color }) => color);

/** Color in the hold panel, or undefined. */
export const held = () => drawnPieces('.js-hold-tetromino')[0]?.color;

export const score = () => $('.js-score').textContent;
export const lines = () => $('.js-lines-score').textContent;
