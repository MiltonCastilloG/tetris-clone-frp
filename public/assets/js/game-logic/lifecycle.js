import { copyLink, hideContinueLater } from '../game-render/copy-link.js';
import { Stream } from '../lib/stream.js';
import { createGameLink, createRunLink } from './links.js';
import { continueLaterClicks, pauseGame, shareRunClicks } from './streams.js';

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
      hideContinueLater();
      alert('You lose');
    }
  };
  topLanding
    .scan((flag) => flag + 1, 0)
    .subscribe((gameEnded) => endGame(gameEnded > 1));

  const togglePause = pauseGame.map(() => (paused) => !paused);
  const pauseToCopy = Stream.merge(shareRunClicks, continueLaterClicks)
    .filter(() => !lost)
    .map(() => () => true);
  Stream.merge(togglePause, pauseToCopy)
    .scan((paused, change) => change(paused), false)
    .subscribe((paused) => {
      setPaused(paused);
      if (paused) Stream.pauseAll(movementTicks, safeRotateKeyDowns, movements);
      else Stream.resumeAll(movementTicks, safeRotateKeyDowns, movements);
    });

  const copyLinkMadeBy = (createLink) => () =>
    copyLink(
      createLink(window.location.href, {
        tetrominoState: tetromino.getState(),
        mapState: lockedMap.getState(),
        boardState: boardData.getState(),
      }),
      lost ? 'Link copied.' : 'Link copied. Game paused.'
    );
  shareRunClicks.subscribe(copyLinkMadeBy(createRunLink));
  continueLaterClicks.subscribe(copyLinkMadeBy(createGameLink));
};
