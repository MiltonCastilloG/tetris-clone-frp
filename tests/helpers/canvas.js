// A 2D context that draws nothing and remembers the plain-colored rectangles
// filled since the canvas was last cleared.
export const createCanvasContext = () => {
  const noop = () => {};
  const gradient = { addColorStop: noop };
  const saved = [];
  const ctx = {
    fills: [],
    fillStyle: '#000',
    globalAlpha: 1,
    clearRect: () => {
      ctx.fills = [];
    },
    fillRect: (x, y, width, height) => {
      if (typeof ctx.fillStyle !== 'string') return;
      const [color, alpha] = [ctx.fillStyle, ctx.globalAlpha];
      ctx.fills.push({ color, alpha, x, y, width, height });
    },
    save: () => saved.push([ctx.fillStyle, ctx.globalAlpha]),
    restore: () => {
      [ctx.fillStyle, ctx.globalAlpha] = saved.pop();
    },
    createLinearGradient: () => gradient,
  };
  [
    'setTransform',
    'beginPath',
    'moveTo',
    'lineTo',
    'stroke',
    'strokeRect',
    'rect',
    'clip',
  ].forEach((name) => {
    ctx[name] = noop;
  });
  return ctx;
};
