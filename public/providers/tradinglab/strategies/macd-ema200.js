// MACD cắt + EMA200. Video: #1.
import { ema, map } from '../../../backtest/lib.js';

export default {
  id: 'macd-ema200',
  name: 'MACD cắt + EMA200',
  videos: [1],
  rules: 'MACD cắt lên dưới mức 0, giá trên EMA200. Stop ở EMA200, target 1,5R.',
  signals(x) {
    const e = x.ema(200), fast = x.ema(12), slow = x.ema(26), m = map(x.n, (i) => fast[i] - slow[i]), signal = ema(m, 9);
    return x.market((i, s) => x.crossed(m, signal, i, s) && s * m[i] < 0 && s * (x.c[i] - e[i]) > 0, (i) => e[i], { rr: 1.5 });
  },
};
