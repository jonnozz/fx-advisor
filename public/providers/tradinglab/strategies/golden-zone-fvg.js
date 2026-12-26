// Fibonacci golden zone + FVG. Video: #47, #122, #147.
import { zones } from '../../../backtest/lib.js';

export default {
  id: 'golden-zone-fvg',
  name: 'Fibonacci golden zone + FVG',
  videos: [47, 122, 147],
  rules: 'FVG nằm trong vùng hồi 0,618-0,79 của nhịp vừa phá cấu trúc.',
  signals(x) {
    return zones(x, 'golden');
  },
};
