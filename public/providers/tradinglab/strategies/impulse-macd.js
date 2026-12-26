// Impulse MACD vùng xa. Video: #41.
// Giả định thêm vì video không nêu rõ: mức xa là 1 ATR.
import { ema, map, rma, sma } from '../../../backtest/lib.js';

export default {
  id: 'impulse-macd',
  name: 'Impulse MACD vùng xa',
  videos: [41],
  rules: 'Impulse MACD cắt đường tín hiệu khi đang ở xa mức 0. Stop ở swing, target 1,5R.',
  signals(x) {
    const mid = map(x.n, (i) => (x.h[i] + x.l[i] + x.c[i]) / 3), hi = rma(x.h, 34), lo = rma(x.l, 34), e = ema(mid, 34), e2 = ema(e, 34), md = map(x.n, (i) => { const z = 2 * e[i] - e2[i]; return z > hi[i] ? z - hi[i] : z < lo[i] ? z - lo[i] : 0; }), signal = sma(md, 9);
    return x.market((i, s) => x.crossed(md, signal, i, s) && s * md[i] < -x.atr[i], (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i] - s * 0.1 * x.atr[i], { rr: 1.5 });
  },
};
