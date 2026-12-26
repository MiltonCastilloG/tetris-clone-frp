import { describe, expect, it } from 'vitest';
import { updateTetrominoPosition } from '../../public/assets/js/game-logic/reducers.js';
import {
  currentTetromino,
  getRandomTetromino,
  getSpecificTetromino,
} from '../../public/assets/js/game-logic/tetromino.js';
import { TETROMINO_DEFINITIONS } from '../../public/assets/js/lib/tetromino-definitions.js';
import { TETROMINO_COLORS } from '../../public/assets/js/lib/tetrominoes.js';

const cells = (piece) => currentTetromino(piece).map(({ x, y }) => `${x},${y}`);
const act = (piece, ...actions) =>
  actions.reduce(updateTetrominoPosition, piece);

describe('Pieces', () => {
  it('given each of the seven pieces, when it appears, then it is at the top, centered and in orientation 0', () => {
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

  it('given a random draw, when 500 pieces are drawn, then all seven come up', () => {
    const drawn = new Set(
      Array.from({ length: 500 }, () => getRandomTetromino().color)
    );
    expect([...drawn].sort()).toEqual([...TETROMINO_COLORS].sort());
  });

  it('given a piece, when it moves down, left or right, then every cell moves one step that way', () => {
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

  it('given a piece that has moved, when it rotates, then it keeps its position', () => {
    const moved = act(
      getSpecificTetromino('lightblue'),
      { type: 'DOWN' },
      { type: 'HORIZONTAL', direction: 1 },
      { type: 'CHANGE_ORIENTATION', rotationDirection: 1 }
    );
    expect(cells(moved)).toEqual(['6,1', '6,2', '6,3', '6,4']);
  });

  // Orientations 0 to 3 from left to right, each in a 4x4 box.
  it.each([
    [
      'yellow',
      '.##.  .##.  .##.  .##.',
      '.##.  .##.  .##.  .##.',
      '....  ....  ....  ....',
      '....  ....  ....  ....',
    ],
    [
      'lightblue',
      '....  ..#.  ....  .#..',
      '####  ..#.  ....  .#..',
      '....  ..#.  ####  .#..',
      '....  ..#.  ....  .#..',
    ],
    [
      'orange',
      '###.  .#..  #...  .##.',
      '..#.  .#..  ###.  .#..',
      '....  ##..  ....  .#..',
      '....  ....  ....  ....',
    ],
    [
      'blue',
      '....  #...  ..#.  ##..',
      '###.  #...  ###.  .#..',
      '#...  ##..  ....  .#..',
      '....  ....  ....  ....',
    ],
    [
      'red',
      '.##.  .#..  ....  #...',
      '##..  .##.  .##.  ##..',
      '....  ..#.  ##..  .#..',
      '....  ....  ....  ....',
    ],
    [
      'purple',
      '....  .#..  .#..  .#..',
      '###.  ##..  ###.  .##.',
      '.#..  .#..  ....  .#..',
      '....  ....  ....  ....',
    ],
    [
      'green',
      '##..  ..#.  ....  .#..',
      '.##.  .##.  ##..  ##..',
      '....  .#..  .##.  #...',
      '....  ....  ....  ....',
    ],
  ])(
    'given a %s piece, when it is in each orientation, then it has the right shape',
    (color, ...shapes) => {
      const drawn = TETROMINO_DEFINITIONS[color].states.map(({ blocks }) => {
        const box = Array.from({ length: 4 }, () => Array(4).fill('.'));
        blocks.forEach(({ x, y }) => {
          box[y][x] = '#';
        });
        return box.map((row) => row.join(''));
      });
      expect(
        shapes.map((_, y) => drawn.map((box) => box[y]).join('  '))
      ).toEqual(shapes);
    }
  );

  it('given a piece in its first orientation, when it turns four times either way, then it is back in that orientation', () => {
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

  it('given a rotation that needs a kick, when the piece rotates, then it shifts by that kick', () => {
    const kicked = act(getSpecificTetromino('lightblue'), {
      type: 'CHANGE_ORIENTATION',
      rotationDirection: 1,
      rotationKick: { dx: 2, dy: -1 },
    });
    expect(cells(kicked)).toEqual(['7,-1', '7,0', '7,1', '7,2']);
  });
});
