import { ENABLE_SERVER_SAVE } from '../config/features.js';
import {
  createFreshGamePayload,
  createLoadedGamePayload,
  startGameLoop,
} from '../initGame.js';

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
  const hashInput = document.querySelector('.js-game-hash');
  const hashBtn = document.querySelector('.js-game-hash-btn');

  const showInputForFetch = () => {
    loadBtn.style.display = 'none';
    const restoreForm = hashInput.closest('.restore-form');
    if (restoreForm) {
      restoreForm.classList.add('is-open');
    }
    hashInput.style.visibility = 'visible';
    hashBtn.style.visibility = 'visible';
    hashInput.focus();
  };

  if (loadBtn && hashInput && hashBtn) {
    loadBtn.addEventListener('click', showInputForFetch);

    hashBtn.addEventListener('click', async () => {
      const hash = hashInput.value;
      const states = await createLoadedGamePayload(hash);
      showBoard();
      startGameLoop(states);
    });
  }
}
