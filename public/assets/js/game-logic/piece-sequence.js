import { PIECE_LETTERS } from '../lib/piece-letters.js';
import { getSpecificTetromino } from './tetromino.js';

const UINT32_RANGE = 2 ** 32;
const COLORS = Object.values(PIECE_LETTERS);

export const createSeed = () => Math.floor(Math.random() * UINT32_RANGE);

// SplitMix32. It reaches any position directly, so continuing a long game
// doesn't have to draw all its earlier pieces again.
const randomAt = (seed, index) => {
  let x = (seed + Math.imul(index + 1, 0x9e3779b9)) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / UINT32_RANGE;
};

/** The piece at a position of a run, counting from 0. */
export const getTetrominoAt = (seed, index) =>
  getSpecificTetromino(
    COLORS[Math.floor(randomAt(seed, index) * COLORS.length)]
  );

/** The piece that enters the queue next. */
export const getNextTetromino = ({ seed, drawn }) =>
  getTetrominoAt(seed, drawn);
