// Engulfing + EMA200 + RSI 50. Video: #8.
import { engulfing } from '../../../backtest/lib.js';

export default {
  id: 'engulfing-ema200',
  name: 'Engulfing + EMA200 + RSI 50',
  videos: [8],
  rules: 'Nến nhấn chìm thuận phía EMA200 và RSI14 đúng phía 50. Stop 2 lần chiều dài nến, target 2R.',
  signals(x) {
    const e = x.ema(200), r = x.rsi(14);
    return x.market((i, s) => engulfing(x, i, s) && s * (x.c[i] - e[i]) > 0 && s * (r[i] - 50) > 0, (i, s) => x.c[i] - s * 2 * (x.h[i] - x.l[i]), { rr: 2 });
  },
};
