import { pipe, findLinesToClear } from '../shared/utils.js';
import { checkTetrominoOutOfRoom } from '../shared/collision.js';
import { getNextTetromino } from './piece-sequence.js';
import {
  removeFallingPiece,
  addTetrominoToBoard,
  remapLockedMapVisualization,
  flashLineClearRows,
} from '../game-render/board.js';

export const createSettlement = ({
  tetromino,
  boardData,
  lockedMap,
  lockedMapState,
  getCurrentTetromino,
  fillMapSpace,
  resetDelayClockTicksForNewPiece,
}) => {
  const settleCurrentTetromino = () => {
    const newTetromino = boardData.getState().tetrominoQueue[0];
    const nextTetromino = getNextTetromino(boardData.getState());

    resetDelayClockTicksForNewPiece();
    removeFallingPiece();
    getCurrentTetromino().forEach(fillMapSpace(tetromino.getState().color));
    const linesToClear = findLinesToClear(lockedMapState());

    tetromino.dispatch({ type: 'RESTART', newState: newTetromino });
    if (linesToClear.length > 0) {
      flashLineClearRows(linesToClear);
      lockedMap.dispatch({ type: 'CLEAR_LINES', yPositions: linesToClear });
      boardData.dispatch({
        type: 'COMPLETE_LANDING',
        lastInBank: nextTetromino,
        linesCleared: linesToClear.length,
      });
    } else
      boardData.dispatch({
        type: 'PARTIAL_LANDING',
        lastInBank: nextTetromino,
      });

    remapLockedMapVisualization(lockedMapState());
    addTetrominoToBoard(newTetromino);
  };
  const settleCurrentTetrominoIfSafe = () => {
    if (!pipe(getCurrentTetromino, checkTetrominoOutOfRoom(lockedMapState))()) {
      settleCurrentTetromino();
    }
  };

  return { settleCurrentTetromino, settleCurrentTetrominoIfSafe };
};
