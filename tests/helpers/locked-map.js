import { rows } from './game.js';

/** Locked cells for the rules: empty except for the given bottom rows. */
export const lockedMap = (...bottom) =>
  rows(...bottom).map((row) =>
    [...row].map((cell) => (cell === '.' ? 0 : 'red'))
  );
