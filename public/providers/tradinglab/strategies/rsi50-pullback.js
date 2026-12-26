// RSI hồi về 50 theo trend. Video: #68.
import { highest, lowest } from '../../../backtest/lib.js';

export default {
  id: 'rsi50-pullback',
  name: 'RSI hồi về 50 theo trend',
  videos: [68],
  rules: 'Trend EMA50/200, RSI từng vượt 65 rồi hồi và cắt lại mức 50. Target 1,5R.',
  signals(x) {
    const a = x.ema(50), b = x.ema(200), r = x.rsi(14), max = highest(r, 20), min = lowest(r, 20);
    return x.market((i, s) => s * (x.c[i] - b[i]) > 0 && s * (a[i] - b[i]) > 0 && s * (r[i] - 50) > 0 && s * (r[i - 1] - 50) <= 0 && (s > 0 ? max[i] > 65 : min[i] < 35), (i, s) => (s > 0 ? x.low(10) : x.high(10))[i], { rr: 1.5 });
  },
};
