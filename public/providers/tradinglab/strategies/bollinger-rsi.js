// Bollinger 30 + RSI 13 về giữa. Video: #2.
import { map, sma } from '../../../backtest/lib.js';

export default {
  id: 'bollinger-rsi',
  name: 'Bollinger 30 + RSI 13 về giữa',
  videos: [2],
  rules: 'Giá đóng ngoài dải Bollinger 30, RSI13 dưới 25 hoặc trên 75, đánh ngược về đường giữa. Stop 2 ATR.',
  signals(x) {
    const mid = x.sma(30), r = x.rsi(13), sq = sma(x.c.map((v) => v * v), 30), sd = map(x.n, (i) => Math.sqrt(Math.max(sq[i] - mid[i] ** 2, 0)));
    return x.market((i, s) => s * (x.c[i] - (mid[i] - s * 2 * sd[i])) < 0 && s * (r[i] - 50) < -25, (i, s) => x.c[i] - s * 2 * x.atr[i], { target: (i) => mid[i] });
  },
};
