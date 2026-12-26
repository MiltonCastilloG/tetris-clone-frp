import { describe, expect, it } from 'vitest';
import {
  ghost,
  held,
  lines,
  openPage,
  playfield,
  press,
  queue,
  rows,
  score,
  startGame,
  tick,
} from './helpers/game.js';

const $ = (selector) => document.querySelector(selector);

describe('Starting', () => {
  it('shows the menu first', async () => {
    await openPage();
    expect($('.js-menu-container').style.display).toBe('');
    expect($('.js-game-container').style.visibility).toBe('hidden');
  });

  it('shows an empty board, the first piece, the queue and the music', async () => {
    await startGame('purple', 'red', 'blue', 'green');
    expect($('.js-menu-container').style.display).toBe('none');
    expect($('.js-game-container').style.visibility).toBe('visible');
    expect($('.music').play).toHaveBeenCalled();
    expect(playfield().slice(0, 4)).toEqual([
      '..........',
      '...ppp....',
      '....p.....',
      '..........',
    ]);
    expect(queue()).toEqual(['red', 'blue', 'green']);
    expect(held()).toBeUndefined();
    expect([score(), lines()]).toEqual(['0', '0']);
  });
});

describe('Moving the piece', () => {
  it('falls one row per tick', async () => {
    await startGame('yellow');
    tick(3);
    expect(playfield().slice(2, 6)).toEqual([
      '..........',
      '.....yy...',
      '.....yy...',
      '..........',
    ]);
  });

  it('moves with the arrows and stops at the walls', async () => {
    await startGame('yellow');
    press('ArrowLeft');
    expect(playfield()[0]).toBe('....yy....');
    press('ArrowLeft', 9);
    expect(playfield()[0]).toBe('yy........');
    press('ArrowRight', 20);
    expect(playfield()[0]).toBe('........yy');
  });

  it('rotates right with S and left with A', async () => {
    await startGame('purple');
    tick();
    press('KeyS');
    expect(playfield().slice(1, 4)).toEqual([
      '....p.....',
      '...pp.....',
      '....p.....',
    ]);
    press('KeyA', 2);
    expect(playfield().slice(1, 4)).toEqual([
      '....p.....',
      '....pp....',
      '....p.....',
    ]);
  });

  it('stays rotated as it falls', async () => {
    await startGame('purple');
    press('KeyS');
    tick(2);
    expect(playfield().slice(2, 5)).toEqual([
      '....p.....',
      '...pp.....',
      '....p.....',
    ]);
  });

  it('shows a ghost where the piece would land', async () => {
    await startGame('purple');
    press('ArrowLeft');
    expect(ghost()).toEqual(rows('..ppp.....', '...p......'));
  });
});

describe('Landing', () => {
  it('hard drops with the up arrow and brings the next piece', async () => {
    await startGame('purple', 'red', 'blue', 'green', 'orange');
    press('ArrowUp');
    expect(playfield().slice(18)).toEqual(['...ppp....', '....p.....']);
    expect(playfield().slice(0, 2)).toEqual(['....rr....', '...rr.....']);
    expect(queue()).toEqual(['blue', 'green', 'orange']);
  });

  it('lands on top of locked cells', async () => {
    await startGame('yellow');
    press('ArrowUp', 2);
    expect(playfield().slice(15)).toEqual([
      '..........',
      '.....yy...',
      '.....yy...',
      '.....yy...',
      '.....yy...',
    ]);
  });

  it('soft drops one row and settles as soon as it reaches the floor', async () => {
    await startGame('yellow', 'red');
    press('ArrowDown');
    expect(playfield()[2]).toBe('.....yy...');
    press('ArrowDown', 16);
    expect(playfield()[0]).toBe('..........');
    press('ArrowDown');
    expect(playfield()[0]).toBe('....rr....');
  });

  it('lets a piece on the floor slide before it settles', async () => {
    await startGame('yellow', 'red');
    tick(19);
    press('ArrowLeft');
    tick(1);
    expect(playfield()[0]).toBe('..........');
    tick(1);
    expect(playfield()[0]).toBe('....rr....');
    expect(playfield()[19]).toBe('....yy....');
  });

  it('clears a full row and adds the score', async () => {
    await startGame('lightblue', 'lightblue', 'yellow', 'red');
    press('ArrowLeft', 3);
    press('ArrowUp');
    press('ArrowRight');
    press('ArrowUp');
    press('ArrowRight', 3);
    press('ArrowUp');
    expect(playfield().slice(18)).toEqual(['..........', '........yy']);
    expect([score(), lines()]).toEqual(['40', '1']);
  });
});

describe('Hold', () => {
  it('keeps the piece and brings the next one from the queue', async () => {
    await startGame('purple', 'red', 'blue', 'green', 'orange');
    tick(5);
    press('KeyD');
    expect(held()).toBe('purple');
    expect(playfield().slice(0, 2)).toEqual(['....rr....', '...rr.....']);
    expect(queue()).toEqual(['blue', 'green', 'orange']);
  });

  it('swaps with the held piece, once until the next piece', async () => {
    await startGame('purple', 'red', 'blue', 'green', 'orange');
    press('KeyD');
    press('ArrowUp');

    press('KeyD');
    expect(held()).toBe('blue');
    expect(playfield()[1]).toBe('...ppp....');
    expect(queue()).toEqual(['green', 'orange', 'purple']);

    press('KeyD');
    expect(held()).toBe('blue');

    press('ArrowUp');
    press('KeyD');
    expect(held()).toBe('green');
  });
});

describe('Pausing', () => {
  it.each([
    ['Space', () => press('Space')],
    ['the button', () => $('.js-pause-btn').click()],
  ])(
    'given a falling piece, when the game is paused with %s, then the piece stops until it is pressed again',
    async (_, togglePause) => {
      await startGame('yellow');
      togglePause();
      tick(3);
      press('ArrowLeft');
      expect(playfield()[0]).toBe('.....yy...');

      togglePause();
      tick();
      press('ArrowLeft');
      expect(playfield().slice(0, 2)).toEqual(['..........', '....yy....']);
    }
  );

  it.each(['ArrowDown', 'ArrowUp', 'KeyD', 'KeyA', 'KeyS'])(
    'given a paused game, when %s is pressed, then nothing changes until the game is resumed',
    async (code) => {
      await startGame('purple', 'yellow', 'red', 'green');
      const view = () => [playfield(), queue(), held()];
      const before = view();
      press('Space');
      press(code);
      expect(view()).toEqual(before);

      press('Space');
      press(code);
      expect(view()).not.toEqual(before);
    }
  );
});

describe('Losing', () => {
  it('ends the game when a new piece has no room', async () => {
    await startGame('yellow');
    press('ArrowUp', 10);
    expect(window.alert).not.toHaveBeenCalled();
    tick();
    expect(window.alert).toHaveBeenCalledExactlyOnceWith('You lose');

    tick(5);
    expect(window.alert).toHaveBeenCalledOnce();
  });
});

describe('Playfield size', () => {
  it.each([
    [768, '300px', '600px'],
    [400, '170px', '340px'],
  ])('fits a window %i high with square cells', async (height, ...size) => {
    window.innerHeight = height;
    await openPage();
    const { style } = $('.js-board');
    expect([style.width, style.height]).toEqual(size);
  });
});
