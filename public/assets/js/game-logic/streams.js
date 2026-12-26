import { CLOCK_TICK_MS } from '../config/settings.js';
import { isShareDialogOpen } from '../game-render/share-dialog.js';
import { Stream } from '../lib/stream.js';

export const ticks = new Stream((next) => setInterval(next, CLOCK_TICK_MS));
// Keys pressed in the share dialog are not for the game.
export const keyDowns = new Stream((next) =>
  document.addEventListener('keydown', next)
).filter(() => !isShareDialogOpen());
const isSpace = (event) => 'Space' === event.code;
const clicksOn = (selector) =>
  new Stream((next) =>
    document.querySelector(selector).addEventListener('click', next)
  );
export const pauseBtnClicks = clicksOn('.js-pause-btn');
export const shareClicks = clicksOn('.js-share-btn');
const spaceKeyDowns = keyDowns.filter(isSpace).map((event) => {
  event.preventDefault();
  return event;
});
export const pauseGame = Stream.merge(pauseBtnClicks, spaceKeyDowns);
