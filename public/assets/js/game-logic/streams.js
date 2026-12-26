import { CLOCK_TICK_MS } from '../config/settings.js';
import { Stream } from '../lib/stream.js';

export const ticks = new Stream((next) => setInterval(next, CLOCK_TICK_MS));
export const keyDowns = new Stream((next) =>
  document.addEventListener('keydown', next)
);
const isSpace = (event) => 'Space' === event.code;
const clicksOn = (selector) =>
  new Stream((next) =>
    document.querySelector(selector).addEventListener('click', next)
  );
export const pauseBtnClicks = clicksOn('.js-pause-btn');
export const shareRunClicks = clicksOn('.js-share-run-btn');
export const continueLaterClicks = clicksOn('.js-continue-later-btn');
const spaceKeyDowns = keyDowns.filter(isSpace).map((event) => {
  event.preventDefault();
  return event;
});
export const pauseGame = Stream.merge(pauseBtnClicks, spaceKeyDowns);
