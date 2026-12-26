import { describe, expect, it } from 'vitest';
import {
  currentTetromino,
  getSpecificTetromino,
} from '../../public/assets/js/game-logic/tetromino.js';
import {
  checkTetrominoCollisionBottom,
  checkTetrominoCollisionLeft,
  checkTetrominoCollisionRight,
  checkTetrominoCollisionTop,
  checkTetrominoOutOfRoom,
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

  it('given an empty board, when a piece is next to a wall or the floor, then it cannot move further that way', () => {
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

  it('given locked cells beside or below a piece, when it tries to move there, then it cannot', () => {
    const map = on(lockedMap('....r..r..', '..........'));
    const piece = pieceAt('yellow', 0, 17);

    expect(map(checkTetrominoCollisionLeft)(piece)).toBe(false);
    expect(map(checkTetrominoCollisionRight)(piece)).toBe(false);
    expect(
      on(lockedMap('.....r....'))(checkTetrominoCollisionBottom)(piece)
    ).toBe(false);
  });

  it('given a piece near the top, when any of its cells is on the top row, then it touches the top', () => {
    expect(checkTetrominoCollisionTop([{ y: 0 }, { y: 1 }])).toBe(true);
    expect(checkTetrominoCollisionTop([{ y: 1 }, { y: 2 }])).toBe(false);
  });
});

describe('Out of room', () => {
  const outOfRoom = (map, piece) =>
    checkTetrominoOutOfRoom(() => map)(currentTetromino(piece));

  it('given an empty or a stacked board, when a piece is on the top row or on locked cells, then it is out of room', () => {
    const full = lockedMap(...Array(19).fill('rrrrr.....'));
    expect(outOfRoom(lockedMap(), pieceAt('purple', 0, 0))).toBe(false);
    expect(outOfRoom(lockedMap(), pieceAt('yellow', 0, 0))).toBe(true);
    expect(outOfRoom(full, pieceAt('purple', 0, 0))).toBe(true);
    expect(outOfRoom(full, pieceAt('purple', 3, 0))).toBe(false);
  });
});

describe('Rotation kicks', () => {
  const kick = (map, piece, direction = 1) =>
    getValidRotationKick(() => map, direction)(piece);

  it('given open space around a piece, when it rotates, then it is not shifted', () => {
    expect(kick(lockedMap(), pieceAt('purple', 0, 5))).toEqual({
      dx: 0,
      dy: 0,
    });
  });

  it('given a long piece against a wall, when it rotates, then it is shifted one cell away', () => {
    expect(kick(lockedMap(), pieceAt('lightblue', -4, 5, 3))).toEqual({
      dx: 1,
      dy: 0,
    });
    expect(kick(lockedMap(), pieceAt('lightblue', 4, 5, 1))).toEqual({
      dx: -1,
      dy: 0,
    });
  });

  it('given a long piece whose far side is against a wall, when it rotates, then it is shifted two cells away', () => {
    expect(kick(lockedMap(), pieceAt('lightblue', -5, 5, 1))).toEqual({
      dx: 2,
      dy: 0,
    });
    expect(kick(lockedMap(), pieceAt('lightblue', 5, 5, 3))).toEqual({
      dx: -2,
      dy: 0,
    });
  });

  it('given a piece on the floor, when it rotates, then it is shifted one cell up', () => {
    expect(kick(lockedMap(), pieceAt('purple', 0, 18, 2))).toEqual({
      dx: 0,
      dy: -1,
    });
  });

  it('given a piece in a well one cell wide, when it tries to rotate, then no shift makes it fit', () => {
    const well = Array(20).fill('rrrrr.rrrr');
    expect(kick(lockedMap(...well), pieceAt('lightblue', 0, 5, 1))).toBeNull();
  });
});
