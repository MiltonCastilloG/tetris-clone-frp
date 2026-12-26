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
import { TETROMINO_COLORS } from '../public/assets/js/lib/tetrominoes.js';

const $ = (selector) => document.querySelector(selector);

describe('Starting', () => {
  it('given no game has started, when the page opens, then the menu shows and the game is hidden', async () => {
    await openPage();
    expect($('.js-menu-container').style.display).toBe('');
    expect($('.js-game-container').style.visibility).toBe('hidden');
  });

  it('given the menu, when a game starts, then it shows an empty board, the first piece and the queue, and plays the music', async () => {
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
  it('given a falling piece, when three ticks pass, then it is three rows lower', async () => {
    await startGame('yellow');
    tick(3);
    expect(playfield().slice(2, 6)).toEqual([
      '..........',
      '.....yy...',
      '.....yy...',
      '..........',
    ]);
  });

  it('given a falling piece, when the left or right arrow is pressed, then it moves that way until it reaches the wall', async () => {
    await startGame('yellow');
    press('ArrowLeft');
    expect(playfield()[0]).toBe('....yy....');
    press('ArrowLeft', 9);
    expect(playfield()[0]).toBe('yy........');
    press('ArrowRight', 20);
    expect(playfield()[0]).toBe('........yy');
  });

  it('given a falling piece, when S or A is pressed, then it rotates right with S and left with A', async () => {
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

  it('given a rotated piece, when it falls, then it stays rotated', async () => {
    await startGame('purple');
    press('KeyS');
    tick(2);
    expect(playfield().slice(2, 5)).toEqual([
      '....p.....',
      '...pp.....',
      '....p.....',
    ]);
  });

  it('given an upright long piece against the wall, when it rotates, then it moves away from the wall to fit', async () => {
    await startGame('lightblue');
    press('KeyS');
    press('ArrowRight', 9);
    expect(playfield()[2]).toBe('.........c');
    press('KeyS');
    expect(playfield()[2]).toBe('......cccc');
  });

  it('given an upright long piece in a narrow well, when S or A is pressed, then it does not rotate', async () => {
    await startGame('yellow', 'yellow', 'yellow', 'lightblue');
    for (let i = 0; i < 3; i += 1) {
      press('ArrowRight', 2);
      press('ArrowUp');
    }
    press('KeyS');
    press('ArrowRight', 4);
    tick(15);
    const inTheWell = playfield();
    expect(inTheWell.slice(14)).toEqual([
      '.......yy.',
      '.......yyc',
      '.......yyc',
      '.......yyc',
      '.......yyc',
      '.......yy.',
    ]);
    press('KeyS');
    expect(playfield()).toEqual(inTheWell);
    press('KeyA');
    expect(playfield()).toEqual(inTheWell);
  });

  it('given a falling piece, when it moves sideways, then the ghost shows where it would land', async () => {
    await startGame('purple');
    press('ArrowLeft');
    expect(ghost()).toEqual(rows('..ppp.....', '...p......'));
  });
});

describe('Landing', () => {
  it('given a falling piece and a queue, when the up arrow is pressed, then the piece lands on the floor and the next one appears', async () => {
    await startGame('purple', 'red', 'blue', 'green', 'orange');
    press('ArrowUp');
    expect(playfield().slice(18)).toEqual(['...ppp....', '....p.....']);
    expect(playfield().slice(0, 2)).toEqual(['....rr....', '...rr.....']);
    expect(queue()).toEqual(['blue', 'green', 'orange']);
  });

  it('given a piece locked on the floor, when another drops above it, then it lands on top', async () => {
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

  it('given a falling piece, when the down arrow is pressed, then it drops one row, and settles as soon as it reaches the floor', async () => {
    await startGame('yellow', 'red');
    press('ArrowDown');
    expect(playfield()[2]).toBe('.....yy...');
    press('ArrowDown', 16);
    expect(playfield()[0]).toBe('..........');
    press('ArrowDown');
    expect(playfield()[0]).toBe('....rr....');
  });

  it('given a piece that has just touched the floor, when it moves sideways, then it slides before it settles', async () => {
    await startGame('yellow', 'red');
    tick(19);
    press('ArrowLeft');
    tick(1);
    expect(playfield()[0]).toBe('..........');
    tick(1);
    expect(playfield()[0]).toBe('....rr....');
    expect(playfield()[19]).toBe('....yy....');
  });

  it('given a row missing two cells, when a piece fills them, then the row clears and scores 40 points', async () => {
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

  it('given two rows missing the same two cells, when one piece fills them, then both rows clear and score 100 points', async () => {
    await startGame('yellow');
    [-5, -3, -1, 1, 3].forEach((move) => {
      press(move < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(move));
      press('ArrowUp');
    });
    expect(playfield().slice(2)).toEqual(rows().slice(2));
    expect([score(), lines()]).toEqual(['100', '2']);
  });
});

describe('Hold', () => {
  it('given an empty hold, when hold is pressed, then the piece is held and the next one comes from the queue', async () => {
    await startGame('purple', 'red', 'blue', 'green', 'orange');
    tick(5);
    press('KeyD');
    expect(held()).toBe('purple');
    expect(playfield().slice(0, 2)).toEqual(['....rr....', '...rr.....']);
    expect(queue()).toEqual(['blue', 'green', 'orange']);
  });

  it('given a held piece and a falling one, when hold is pressed, then they swap, and hold is locked until the next piece', async () => {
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

  it('given a rotated piece, when it is held and taken back, then it appears unrotated', async () => {
    await startGame('purple', 'red');
    press('KeyS');
    press('KeyD', 2);
    expect(playfield().slice(0, 4)).toEqual([
      '..........',
      '...ppp....',
      '....p.....',
      '..........',
    ]);
  });

  it('given hold is locked after a swap, when the piece clears a row, then hold can be used again', async () => {
    await startGame('yellow', 'lightblue', 'lightblue', 'red', 'green');
    press('KeyD');
    press('ArrowLeft', 3);
    press('ArrowUp');
    press('ArrowRight');
    press('ArrowUp');
    press('KeyD');
    expect(held()).toBe('red');
    press('ArrowRight', 3);
    press('ArrowUp');
    expect(lines()).toBe('1');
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
  it.each(TETROMINO_COLORS)(
    'given a stack to the top and a new %s piece that cannot fall, when a tick passes, then the game is lost and nothing moves any more',
    async (color) => {
      await startGame(color);
      press('ArrowUp', 20);
      expect(window.alert).not.toHaveBeenCalled();
      const before = [playfield(), queue()];
      tick();
      expect(window.alert).toHaveBeenCalledExactlyOnceWith('You lose');

      tick(5);
      press('ArrowLeft');
      press('ArrowUp');
      expect([playfield(), queue()]).toEqual(before);
      expect(window.alert).toHaveBeenCalledOnce();
    }
  );

  it('given a new piece that appears on locked cells, when it is dropped and a tick passes, then it does not settle and the game is lost', async () => {
    const stack = Array(8).fill('yellow');
    await startGame(...stack, 'purple', 'purple', 'purple', 'red');
    press('ArrowUp', 10);
    expect(queue()).toEqual(['red', 'yellow', 'yellow']);
    press('ArrowUp');
    expect(queue()).toEqual(['red', 'yellow', 'yellow']);
    tick();
    expect(window.alert).toHaveBeenCalledExactlyOnceWith('You lose');
  });
});

describe('Playfield size', () => {
  it.each([
    [768, '300px', '600px'],
    [400, '170px', '340px'],
  ])(
    'given a window %i high, when the page opens, then the board fits it with square cells',
    async (height, ...size) => {
      window.innerHeight = height;
      await openPage();
      const { style } = $('.js-board');
      expect([style.width, style.height]).toEqual(size);
    }
  );
});
