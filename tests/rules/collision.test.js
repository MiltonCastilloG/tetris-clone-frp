import { describe, expect, it } from 'vitest';
import { getSpecificTetromino } from '../../public/assets/js/game-logic/tetromino.js';
import {
  checkTetrominoCollisionBottom,
  checkTetrominoCollisionLeft,
  checkTetrominoCollisionRight,
  checkTetrominoCollisionTop,
  getValidRotationKick,
} from '../../public/assets/js/shared/collision.js';
import { lockedMap } from '../helpers/locked-map.js';

// A piece moved from where it appears, in the given orientation.
const pieceAt = (color, dx, dy, orientation = 0) => {
  const piece = getSpecificTetromino(color);
  return {
    ...piece,
    orientation,
    tetromino: piece.tetromino.map((form) =>
      form.map(({ x, y }) => ({ x: x + dx, y: y + dy }))
    ),
  };
};
const on =
  (map) =>
  (check, ...rest) =>
    check(() => map, ...rest);

// These checks answer "can it move there?".
describe('Collisions', () => {
  const empty = on(lockedMap());

  it('stop a piece at the walls and the floor', () => {
    const left = empty(checkTetrominoCollisionLeft);
    const right = empty(checkTetrominoCollisionRight);
    const down = empty(checkTetrominoCollisionBottom);

    expect([left(pieceAt('yellow', -4, 0)), left(pieceAt('yellow', -5, 0))]) //
      .toEqual([true, false]);
    expect([right(pieceAt('yellow', 2, 0)), right(pieceAt('yellow', 3, 0))]) //
      .toEqual([true, false]);
    expect([down(pieceAt('yellow', 0, 17)), down(pieceAt('yellow', 0, 18))]) //
      .toEqual([true, false]);
  });

  it('stop a piece at locked cells', () => {
    const map = on(lockedMap('....r..r..', '..........'));
    const piece = pieceAt('yellow', 0, 17);

    expect(map(checkTetrominoCollisionLeft)(piece)).toBe(false);
    expect(map(checkTetrominoCollisionRight)(piece)).toBe(false);
    expect(
      on(lockedMap('.....r....'))(checkTetrominoCollisionBottom)(piece)
    ).toBe(false);
  });

  it('tell when a piece touches the top row', () => {
    expect(checkTetrominoCollisionTop([{ y: 0 }, { y: 1 }])).toBe(true);
    expect(checkTetrominoCollisionTop([{ y: 1 }, { y: 2 }])).toBe(false);
  });
});

describe('Rotation kicks', () => {
  const kick = (map, piece, direction = 1) =>
    getValidRotationKick(() => map, direction)(piece);

  it('are not needed in open space', () => {
    expect(kick(lockedMap(), pieceAt('purple', 0, 5))).toEqual({
      dx: 0,
      dy: 0,
    });
  });

  it('push the piece away from a wall', () => {
    expect(kick(lockedMap(), pieceAt('lightblue', -4, 5, 3))).toEqual({
      dx: 1,
      dy: 0,
    });
    expect(kick(lockedMap(), pieceAt('lightblue', 4, 5, 1))).toEqual({
      dx: -1,
      dy: 0,
    });
  });

  it('push the piece up from the floor', () => {
    expect(kick(lockedMap(), pieceAt('purple', 0, 18, 2))).toEqual({
      dx: 0,
      dy: -1,
    });
  });

  it('do not exist when the piece has no room', () => {
    const well = Array(20).fill('rrrrr.rrrr');
    expect(kick(lockedMap(...well), pieceAt('lightblue', 0, 5, 1))).toBeNull();
  });
});
