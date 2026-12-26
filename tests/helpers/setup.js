import { afterEach, beforeEach, vi } from 'vitest';
import { createCanvasContext } from './canvas.js';
import { recordListeners, removeListeners } from './listeners.js';

recordListeners();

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
  removeListeners();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetModules();
  document.body.innerHTML = '';
});
