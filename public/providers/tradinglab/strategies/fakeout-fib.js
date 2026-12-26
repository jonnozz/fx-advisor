// Phá giả + phá thật + Fibonacci 0,618. Video: #152, #153.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'fakeout-fib',
  name: 'Phá giả + phá thật + Fibonacci 0,618',
  videos: [152, 153],
  rules: 'Phá giả rồi phá cấu trúc hướng ngược lại, vào khi hồi về 0,618.',
  signals(x) {
    return sweep(x, { entry: 'fib', span: 30, look: 50, minRr: 1, closeInside: true });
  },
};
