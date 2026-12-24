import { describe, expect, it } from 'vitest';
import { updateTetrominoPosition } from '../../public/assets/js/game-logic/reducers.js';
import {
  currentTetromino,
  getRandomTetromino,
  getSpecificTetromino,
} from '../../public/assets/js/game-logic/tetromino.js';
import { TETROMINO_COLORS } from '../../public/assets/js/lib/tetrominoes.js';

const cells = (piece) => currentTetromino(piece).map(({ x, y }) => `${x},${y}`);
const act = (piece, ...actions) =>
  actions.reduce(updateTetrominoPosition, piece);

describe('Pieces', () => {
  it('appear at the top, centered, in orientation 0', () => {
    const starts = Object.fromEntries(
      TETROMINO_COLORS.map((color) => [
        color,
        cells(getSpecificTetromino(color)).join(' '),
      ])
    );
    expect(starts).toEqual({
      yellow: '5,0 6,0 5,1 6,1',
      lightblue: '3,1 4,1 5,1 6,1',
      orange: '3,0 4,0 5,0 5,1',
      blue: '3,2 3,1 4,1 5,1',
      red: '4,0 5,0 3,1 4,1',
      purple: '3,1 4,1 5,1 4,2',
      green: '3,0 4,0 4,1 5,1',
    });
  });

  it('are drawn at random from all seven', () => {
    const drawn = new Set(
      Array.from({ length: 500 }, () => getRandomTetromino().color)
    );
    expect([...drawn].sort()).toEqual([...TETROMINO_COLORS].sort());
  });

  it('move one cell down, left or right', () => {
    const piece = getSpecificTetromino('yellow');
    expect(cells(act(piece, { type: 'DOWN' }))).toEqual([
      '5,1',
      '6,1',
      '5,2',
      '6,2',
    ]);
    expect(cells(act(piece, { type: 'HORIZONTAL', direction: -1 }))).toEqual([
      '4,0',
      '5,0',
      '4,1',
      '5,1',
    ]);
    expect(cells(act(piece, { type: 'HORIZONTAL', direction: 1 }))).toEqual([
      '6,0',
      '7,0',
      '6,1',
      '7,1',
    ]);
  });

  it('keep their position when they rotate', () => {
    const moved = act(
      getSpecificTetromino('lightblue'),
      { type: 'DOWN' },
      { type: 'HORIZONTAL', direction: 1 },
      { type: 'CHANGE_ORIENTATION', rotationDirection: 1 }
    );
    expect(cells(moved)).toEqual(['6,1', '6,2', '6,3', '6,4']);
  });

  it('return to the first orientation after four turns either way', () => {
    const turns = (rotationDirection) => {
      const orientations = [];
      let piece = getSpecificTetromino('purple');
      for (let i = 0; i < 4; i += 1) {
        piece = act(piece, { type: 'CHANGE_ORIENTATION', rotationDirection });
        orientations.push(piece.orientation);
      }
      return orientations;
    };
    expect(turns(1)).toEqual([1, 2, 3, 0]);
    expect(turns(-1)).toEqual([3, 2, 1, 0]);
  });

  it('shift by the rotation kick when they rotate', () => {
    const kicked = act(getSpecificTetromino('lightblue'), {
      type: 'CHANGE_ORIENTATION',
      rotationDirection: 1,
      rotationKick: { dx: 2, dy: -1 },
    });
    expect(cells(kicked)).toEqual(['7,-1', '7,0', '7,1', '7,2']);
  });
});
