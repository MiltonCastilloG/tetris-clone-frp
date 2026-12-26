import {
  BASE_LINE_CLEAR_SCORE,
  EMPTY_SPACE,
  HORIZONTAL_DIMENSIONS,
} from '../config/settings.js';
import { PIECE_LETTERS } from '../lib/piece-letters.js';
import { checkBlocksCollision } from '../shared/collision.js';
import { findLinesToClear } from '../shared/utils.js';
import { createRunStates } from './game-states.js';
import {
  currentTetromino,
  getSpecificTetromino,
  moveTetrominoByOffset,
} from './tetromino.js';

const VERSION = 1;
const MAX_SEED = 2 ** 32 - 1;
const MIN_DRAWN = 4;
const MAX_DRAWN = 1000000;
const EMPTY_CELL = '0';

const COLOR_LETTERS = Object.fromEntries(
  Object.entries(PIECE_LETTERS).map(([letter, color]) => [color, letter])
);

const toHash = (fields) =>
  `#${Object.entries({ v: VERSION, ...fields })
    .map(([name, value]) => `${name}=${value}`)
    .join('&')}`;

const createLink = (pageAddress, fields) => {
  const url = new URL(pageAddress);
  url.search = '';
  url.hash = toHash(fields);
  return url.href;
};

export const createRunLink = (pageAddress, { boardState: { seed } }) =>
  createLink(pageAddress, { type: 'run', seed });

export const createGameLink = (
  pageAddress,
  { tetrominoState, mapState, boardState }
) => {
  const { color, orientation, tetromino } = tetrominoState;
  const { seed, drawn, tetrominoQueue, hold, lockHold, score, totalLines } =
    boardState;
  const [[start]] = getSpecificTetromino(color).tetromino;
  const [[block]] = tetromino;

  return createLink(pageAddress, {
    type: 'game',
    seed,
    drawn,
    piece: COLOR_LETTERS[color],
    rotation: orientation,
    dx: block.x - start.x,
    dy: block.y - start.y,
    queue: tetrominoQueue.map((piece) => COLOR_LETTERS[piece.color]).join(''),
    hold: hold ? COLOR_LETTERS[hold.color] : '',
    locked: lockHold ? 1 : 0,
    score,
    lines: totalLines,
    board: mapState
      .flat()
      .map((cell) => (cell === EMPTY_SPACE ? EMPTY_CELL : COLOR_LETTERS[cell]))
      .join(''),
  });
};

const WHOLE = '(?:0|[1-9]\\d*)';
const LETTER = `[${Object.keys(PIECE_LETTERS).join('')}]`;

// Every field, once and in order. A part of a link never matches.
const hashPattern = (type, fields) =>
  new RegExp(
    `^#v=${VERSION}&type=${type}&${Object.entries(fields)
      .map(([name, value]) => `${name}=(?<${name}>${value})`)
      .join('&')}$`
  );

const RUN_HASH = hashPattern('run', { seed: WHOLE });
const GAME_HASH = hashPattern('game', {
  seed: WHOLE,
  drawn: WHOLE,
  piece: LETTER,
  rotation: '[0-3]',
  dx: `-?${WHOLE}`,
  dy: `-?${WHOLE}`,
  queue: `${LETTER}{3}`,
  hold: `${LETTER}?`,
  locked: '[01]',
  score: WHOLE,
  lines: WHOLE,
  board: `(?:${LETTER}|${EMPTY_CELL}){200}`,
});

const pieceFromLetter = (letter) => getSpecificTetromino(PIECE_LETTERS[letter]);

const mapFromBoard = (board) =>
  board
    .match(new RegExp(`.{${HORIZONTAL_DIMENSIONS}}`, 'g'))
    .map((row) =>
      [...row].map((cell) =>
        cell === EMPTY_CELL ? EMPTY_SPACE : PIECE_LETTERS[cell]
      )
    );

const readGame = (fields) => {
  const { piece, queue, hold, board } = fields;
  const [seed, drawn, orientation, dx, dy, score, totalLines] = [
    fields.seed,
    fields.drawn,
    fields.rotation,
    fields.dx,
    fields.dy,
    fields.score,
    fields.lines,
  ].map(Number);
  const lockHold = fields.locked === '1';

  const start = pieceFromLetter(piece);
  const tetrominoState = {
    ...start,
    orientation,
    tetromino: moveTetrominoByOffset({ dx, dy }, start),
  };
  const mapState = mapFromBoard(board);

  // A piece can only overlap locked cells where it appears, just before losing.
  const justAppeared = dx === 0 && dy === 0 && orientation === 0;
  const isValid =
    seed <= MAX_SEED &&
    drawn >= MIN_DRAWN &&
    drawn <= MAX_DRAWN &&
    Number.isSafeInteger(score) &&
    Number.isSafeInteger(totalLines) &&
    (hold !== '' || !lockHold) &&
    findLinesToClear(mapState).length === 0 &&
    (justAppeared ||
      checkBlocksCollision(currentTetromino(tetrominoState), mapState));
  if (!isValid) return null;

  return {
    tetrominoState,
    mapState,
    boardState: {
      seed,
      drawn,
      tetrominoQueue: [...queue].map(pieceFromLetter),
      hold: hold ? pieceFromLetter(hold) : undefined,
      score,
      totalLines,
      scoreByLineClear: BASE_LINE_CLEAR_SCORE,
      lockHold,
    },
  };
};

/**
 * Reads the part of an address from "#" on. Gives the type of the link and the
 * states its game starts from, or null if it isn't a valid link.
 */
export const readLink = (hash) => {
  const run = RUN_HASH.exec(hash);
  if (run) {
    const seed = Number(run.groups.seed);
    return seed <= MAX_SEED
      ? { type: 'run', states: createRunStates(seed) }
      : null;
  }

  const game = GAME_HASH.exec(hash);
  const states = game && readGame(game.groups);
  return states && { type: 'game', states };
};
