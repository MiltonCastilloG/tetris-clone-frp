import { describe, expect, it } from 'vitest';
import { BASE_LINE_CLEAR_SCORE } from '../../public/assets/js/config/settings.js';
import { createDelayClock } from '../../public/assets/js/game-logic/delay-clock.js';
import {
  updateBoardData,
  updateLockedMap,
} from '../../public/assets/js/game-logic/reducers.js';
import { findLinesToClear } from '../../public/assets/js/shared/utils.js';
import { lockedMap } from '../helpers/locked-map.js';

describe('Line clears', () => {
  it('given full and unfinished rows, when looking for rows to clear, then only the full ones are found', () => {
    expect(
      findLinesToClear(lockedMap('rrrrrrrrrr', 'rrrr.rrrrr', 'rrrrrrrrrr'))
    ).toEqual([17, 19]);
    expect(findLinesToClear(lockedMap())).toEqual([]);
  });

  it('given full rows between unfinished ones, when they clear, then they go away and the rows above drop', () => {
    const cleared = updateLockedMap(
      lockedMap('r.........', 'rrrrrrrrrr', '.r........', 'rrrrrrrrrr'),
      { type: 'CLEAR_LINES', yPositions: [17, 19] }
    );
    expect(cleared).toEqual(lockedMap('r.........', '.r........'));
  });

  it.each([
    [1, 40],
    [2, 100],
    [3, 300],
    [4, 400],
  ])(
    'given a score of 1000 and 10 lines, when %i rows clear at once, then %i points and those lines are added',
    (linesCleared, points) => {
      const { score, totalLines } = updateBoardData(
        {
          tetrominoQueue: [],
          score: 1000,
          totalLines: 10,
          scoreByLineClear: BASE_LINE_CLEAR_SCORE,
        },
        { type: 'COMPLETE_LANDING', linesCleared }
      );
      expect(score).toBe(1000 + points);
      expect(totalLines).toBe(10 + linesCleared);
    }
  );
});

describe('Delay clock', () => {
  const ticksToSettle = (clock) => {
    let ticks = 1;
    while (!clock.consumeGroundContactTick()) ticks += 1;
    return ticks;
  };

  it('given a piece that touches the ground, when two more ticks pass, then it settles', () => {
    expect(ticksToSettle(createDelayClock())).toBe(3);
  });

  it('given a piece on the ground, when it keeps moving, then the delay starts again, at most 15 times', () => {
    const clock = createDelayClock();
    clock.consumeGroundContactTick();
    for (let moves = 0; moves < 15; moves += 1) {
      expect(clock.consumeGroundContactTick()).toBe(false);
      clock.resetDelayClockTicksFromMovement();
    }
    expect(clock.consumeGroundContactTick()).toBe(false);
    clock.resetDelayClockTicksFromMovement();
    expect(clock.consumeGroundContactTick()).toBe(true);
  });

  it('given a delay already running, when a new piece appears, then the delay starts from zero', () => {
    const clock = createDelayClock();
    clock.consumeGroundContactTick();
    clock.consumeGroundContactTick();
    clock.resetDelayClockTicksForNewPiece();
    expect(ticksToSettle(clock)).toBe(3);
  });
});
