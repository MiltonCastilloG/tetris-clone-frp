import {
  addTetrominoToBoard,
  remapLockedMapVisualization,
} from './game-render/board.js';
import { InitGame } from './game-logic/game.js';

export const startGame = (states) => {
  remapLockedMapVisualization(states.mapState);
  addTetrominoToBoard(states.tetrominoState);
  InitGame(states);
};
