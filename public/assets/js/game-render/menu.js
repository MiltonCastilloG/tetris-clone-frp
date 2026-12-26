import { createRunStates } from '../game-logic/game-states.js';
import { readLink } from '../game-logic/links.js';
import { createSeed } from '../game-logic/piece-sequence.js';
import { startGame } from '../initGame.js';

const LINK_BUTTON_NAMES = { run: 'Play this run', game: 'Continue game' };

const startBtn = document.querySelector('.js-game-start-btn');
const linkBtn = document.querySelector('.js-link-start-btn');
const linkError = document.querySelector('.js-link-error');

let openedLink = null;
let isPlaying = false;

const showBoard = () => {
  document.querySelector('.music').play();
  document.querySelector('.js-menu-container').style.display = 'none';
  document.querySelector('.game-container').style.visibility = 'visible';
};

const play = (states) => {
  isPlaying = true;
  showBoard();
  startGame(states);
};

const showOpenedLink = () => {
  const { hash } = window.location;
  openedLink = hash ? readLink(hash) : null;

  linkBtn.hidden = !openedLink;
  linkBtn.textContent = openedLink ? LINK_BUTTON_NAMES[openedLink.type] : '';
  linkError.hidden = !hash || openedLink !== null;
  startBtn.classList.toggle('btn-primary', !openedLink);
  startBtn.classList.toggle('btn-secondary', openedLink !== null);
};

startBtn.addEventListener('click', () => play(createRunStates(createSeed())));
linkBtn.addEventListener('click', () => play(openedLink.states));

// Opening a link in a tab that already shows the game doesn't load the page.
window.addEventListener('hashchange', () => {
  if (isPlaying) window.location.reload();
  else showOpenedLink();
});

showOpenedLink();
