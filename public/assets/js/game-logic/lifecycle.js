import {
  openShareDialog,
  wireShareDialog,
} from '../game-render/share-dialog.js';
import { Stream } from '../lib/stream.js';
import { createGameLink, createRunLink } from './links.js';
import { pauseGame, shareClicks } from './streams.js';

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
  let lost = false;

  const endGame = (gameEnded) => {
    if (!gameEnded) {
      lost = true;
      Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
      alert('You lose');
    }
  };
  topLanding
    .scan((flag) => flag + 1, 0)
    .subscribe((gameEnded) => endGame(gameEnded > 1));

  const togglePause = pauseGame.map(() => (paused) => !paused);
  const pauseToShare = shareClicks.filter(() => !lost).map(() => () => true);
  Stream.merge(togglePause, pauseToShare)
    .scan((paused, change) => change(paused), false)
    .subscribe((paused) => {
      setPaused(paused);
      if (paused) Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
      else Stream.resumeAll(movementTicks, safeRotateKeyDowns, movements);
    });

  wireShareDialog();
  shareClicks.subscribe(() => {
    const states = {
      tetrominoState: tetromino.getState(),
      mapState: lockedMap.getState(),
      boardState: boardData.getState(),
    };
    const { href } = window.location;
    openShareDialog({
      run: createRunLink(href, states),
      game: lost ? null : createGameLink(href, states),
    });
  });
};
