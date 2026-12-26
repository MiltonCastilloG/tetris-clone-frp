// The page's scripts listen on document and window, which outlive each page.
const listeners = [];

export const recordListeners = () =>
  [document, window].forEach((target) => {
    const add = target.addEventListener.bind(target);
    target.addEventListener = (...args) => {
      listeners.push([target, args]);
      add(...args);
    };
  });

export const removeListeners = () =>
  listeners
    .splice(0)
    .forEach(([target, args]) => target.removeEventListener(...args));
