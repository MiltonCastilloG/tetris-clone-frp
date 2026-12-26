import { BASE_LINE_CLEAR_SCORE, LOCKED_MAP } from '../config/settings.js';
import { getTetrominoAt } from './piece-sequence.js';

/** The states of a run at its start: an empty board and its first pieces. */
export const createRunStates = (seed) => {
  const [tetrominoState, ...tetrominoQueue] = [0, 1, 2, 3].map((index) =>
    getTetrominoAt(seed, index)
  );
  return {
    tetrominoState,
    mapState: structuredClone(LOCKED_MAP),
    boardState: {
      seed,
      drawn: 1 + tetrominoQueue.length,
      tetrominoQueue,
      hold: undefined,
      score: 0,
      totalLines: 0,
      scoreByLineClear: BASE_LINE_CLEAR_SCORE,
      lockHold: false,
    },
  };
};
