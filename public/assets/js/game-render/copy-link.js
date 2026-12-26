const MESSAGE_MS = 4000;

let hideTimer = null;

const showMessage = (text) => {
  const message = document.querySelector('.js-copy-message');
  message.textContent = text;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    message.textContent = '';
  }, MESSAGE_MS);
};

// For pages without the Clipboard API: plain http, or an iframe without
// permission to use it.
const copyFromTextField = (text) => {
  const previousFocus = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.focus({ preventScroll: true });
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFromTextField(text);
  }
};

export const copyLink = async (link, copiedMessage) => {
  const copied = await copyText(link);
  showMessage(copied ? copiedMessage : "The link couldn't be copied.");
};

export const hideContinueLater = () => {
  document.querySelector('.js-continue-later').hidden = true;
};
