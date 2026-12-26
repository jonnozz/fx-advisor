// FVG 4H + quét + CHoCH + Fibonacci. Video: #136.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'fvg-4h-choch-fib',
  name: 'FVG 4H + quét + CHoCH + Fibonacci',
  videos: [136],
  rules: 'Giá vào FVG 4H, quét đáy rồi phá cấu trúc lên; vào khi hồi 0,618. Target ở đỉnh nhịp.',
  signals(x) {
    return sweep(x, { entry: 'fib', span: 30, look: 50, minRr: 1 }).filter((q) => { const big = x.gap4h(q.i, q.side); return big && q.side * (q.stop - big[0]) <= 0; });
  },
};
