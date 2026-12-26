import { ENABLE_SERVER_SAVE } from '../config/features.js';
import { Stream } from '../lib/stream.js';
import { pauseGame, uploadGame } from './streams.js';

export const wireLifecycle = ({
  tetromino,
  lockedMap,
  boardData,
  movementTicks,
  safeRotateKeyDowns,
  movements,
  topLanding,
  setPaused,
}) => {
  const endGame = (gameEnded) => {
    if (!gameEnded) {
      Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
      alert('You lose');
    }
  };
  topLanding
    .scan((flag) => flag + 1, 0)
    .subscribe((gameEnded) => endGame(gameEnded > 1));
  pauseGame
    .scan((running) => !running, true)
    .subscribe((running) => {
      setPaused(!running);
      if (running)
        Stream.resumeAll(movementTicks, safeRotateKeyDowns, movements);
      else Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
    });

  if (ENABLE_SERVER_SAVE && uploadGame) {
    uploadGame
      .scan((flag) => flag + 1, 0)
      .subscribe(async () => {
        Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
        const { fetchForUpload } = await import('../api.js');
        const tetrominoToSave = tetromino.getState();
        const lockedMapToSave = lockedMap.getState();
        const boardDataToSave = boardData.getState();
        const response = await fetchForUpload(
          tetrominoToSave,
          lockedMapToSave,
          boardDataToSave
        );
        const data = await response.json();
        alert(`Game save with hash ${data.hash}`);
      });
  }
};
