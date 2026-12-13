import { ENABLE_SERVER_SAVE } from './config/features.js';
import {
  createFreshGamePayload,
  createLoadedGamePayload,
  startGameLoop,
} from './initGame.js';

const showBoard = () => {
  document.querySelector('.music').play();
  document.querySelector('.js-menu-container').style.display = 'none';
  document.querySelector('.game-container').style.visibility = 'visible';
};

document.querySelector('.js-game-start-btn').addEventListener('click', () => {
  const states = createFreshGamePayload();
  showBoard();
  startGameLoop(states);
});

if (ENABLE_SERVER_SAVE) {
  const loadBtn = document.querySelector('.js-load-btn');
  const gameHashInput = document.querySelector('.js-game-hash');
  const gameHashBtn = document.querySelector('.js-game-hash-btn');

  const showInputForFetch = () => {
    loadBtn.style.display = 'none';
    gameHashInput.style.visibility = 'visible';
    gameHashBtn.style.visibility = 'visible';
  };

  if (loadBtn && gameHashInput && gameHashBtn) {
    loadBtn.addEventListener('click', showInputForFetch);

    gameHashBtn.addEventListener('click', async () => {
      const hash = gameHashInput.value;
      const states = await createLoadedGamePayload(hash);
      showBoard();
      startGameLoop(states);
    });
  }
}
