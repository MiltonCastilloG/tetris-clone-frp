import { afterEach, beforeEach, vi } from 'vitest';
import { createCanvasContext } from './canvas.js';

// The page's scripts listen on document and window, which outlive each test.
const listeners = [];
[document, window].forEach((target) => {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (...args) => {
    listeners.push([target, args]);
    add(...args);
  };
});

// What jsdom doesn't have.
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(window, { innerWidth: 1024, innerHeight: 768 });
  window.matchMedia = () => ({ matches: false });
  window.alert = vi.fn();
  HTMLMediaElement.prototype.play = vi.fn();
  HTMLCanvasElement.prototype.getContext = function () {
    this.fakeContext ??= createCanvasContext();
    return this.fakeContext;
  };
});

afterEach(() => {
  listeners
    .splice(0)
    .forEach(([target, args]) => target.removeEventListener(...args));
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetModules();
  document.body.innerHTML = '';
});
