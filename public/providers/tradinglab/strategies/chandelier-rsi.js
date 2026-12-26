// Chandelier Exit + RSI 25/SMA150. Video: #19.
// Giả định thêm vì video không nêu rõ: bỏ SuperScript vì không có công thức; một target 2R thay cho 4 mức chốt.
import { atr, sma, trailing } from '../../../backtest/lib.js';

export default {
  id: 'chandelier-rsi',
  name: 'Chandelier Exit + RSI 25/SMA150',
  videos: [19],
  rules: 'Chandelier (ATR1, 2,3) báo mua, RSI25 trên SMA150 của nó, giá trên EMA200. Stop ở swing, target 2R.',
  signals(x) {
    const e = x.ema(200), r = x.rsi(25), base = sma(r, 150), dir = trailing(x.c, atr(x.h, x.l, x.c, 1), 2.3).dir;
    return x.market((i, s) => dir[i] === s && dir[i - 1] !== s && s * (r[i] - base[i]) > 0 && s * (x.c[i] - e[i]) > 0, (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i], { rr: 2 });
  },
};
