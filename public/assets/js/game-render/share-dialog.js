const $ = (selector) => document.querySelector(selector);

const selectLink = () => {
  const field = $('.js-share-link');
  field.focus();
  // Backward, so that a long link shows its start.
  field.setSelectionRange(0, field.value.length, 'backward');
  field.scrollLeft = 0;
};

// For pages without the Clipboard API: plain http, or an iframe without
// permission to use it.
const copyFromField = () => {
  selectLink();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFromField();
  }
};

const showMessage = (text) => {
  $('.js-copy-message').textContent = text;
};

const showLink = (link) => {
  const field = $('.js-share-link');
  field.value = link;
  field.scrollLeft = 0;
};

let links = {};

const copyOnClick = (selector, name) =>
  $(selector).addEventListener('click', async () => {
    showLink(links[name]);
    const copied = await copyText(links[name]);
    showMessage(copied ? 'Link copied.' : "The link couldn't be copied.");
  });

export const wireShareDialog = () => {
  copyOnClick('.js-copy-seed-btn', 'run');
  copyOnClick('.js-continue-later-btn', 'game');
  $('.js-share-close-btn').addEventListener('click', () =>
    $('.js-share-dialog').close()
  );
};

/** Without a game link, there is no game to continue. */
export const openShareDialog = ({ run, game }) => {
  links = { run, game };
  $('.js-continue-later').hidden = !game;
  $('.js-share-paused').hidden = !game;
  showLink(run);
  showMessage('');
  $('.js-share-dialog').showModal();
  selectLink();
};

export const isShareDialogOpen = () => $('.js-share-dialog').open;
