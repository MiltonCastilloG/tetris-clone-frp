import { describe, expect, it, vi } from 'vitest';
import { redux } from '../../public/assets/js/lib/redux.js';
import { Stream } from '../../public/assets/js/lib/stream.js';

// A stream fed by hand.
const source = () => {
  const listeners = [];
  return {
    stream: new Stream((next) => listeners.push(next)),
    send: (...values) =>
      values.forEach((value) => listeners.forEach((next) => next(value))),
  };
};

describe('Streams', () => {
  it('given a stream of values, when it is filtered, mapped and accumulated, then the listener gets each running result', () => {
    const seen = vi.fn();
    Stream.of(1, 2, 3, 4)
      .filter((x) => x % 2 === 0)
      .map((x) => x * 10)
      .scan((sum, x) => sum + x, 0)
      .subscribe(seen);
    expect(seen.mock.calls).toEqual([[20], [60]]);
  });

  it('given two streams, when they are merged, then the listener gets the values of both in order', () => {
    const [a, b, seen] = [source(), source(), vi.fn()];
    Stream.merge(a.stream, b.stream).subscribe(seen);
    a.send(1);
    b.send(2);
    a.send(3);
    expect(seen.mock.calls).toEqual([[1], [2], [3]]);
  });

  it('given another stream that has sent values, when a value arrives, then it is paired with the latest of them', () => {
    const [main, other, seen] = [source(), source(), vi.fn()];
    main.stream.withLatestFrom(other.stream).subscribe(seen);
    other.send('a', 'b');
    main.send(1);
    expect(seen).toHaveBeenCalledExactlyOnceWith(['b', 1]);
  });

  it('given a paused stream, when values arrive, then they are dropped and the last one is kept until it resumes', () => {
    const { stream, send } = source();
    const seen = vi.fn();
    stream.subscribe(seen);
    send(1);
    Stream.pauseAll(stream);
    send(2);
    expect(stream.getLast()).toBe(1);
    Stream.resumeAll(stream);
    send(3);
    expect(seen.mock.calls).toEqual([[1], [3]]);
  });
});

describe('Store', () => {
  it('given a store with a subscriber, when actions are dispatched, then the subscriber gets the new state', () => {
    const store = redux.createStore((state = 0, { add = 0 }) => state + add);
    const seen = vi.fn();
    store.subscribe(seen);
    store.dispatch({ add: 2 });
    store.dispatch({ add: 3 });
    expect(store.getState()).toBe(5);
    expect(seen).toHaveBeenLastCalledWith(5);
  });
});
