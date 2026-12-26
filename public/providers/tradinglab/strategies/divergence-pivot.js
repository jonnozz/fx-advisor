// Phân kỳ RSI + EMA50 + pivot ngày. Video: #17, #35.
// Giả định thêm vì video không nêu rõ: RSI 14, stop ở swing phân kỳ.
import { map, sign } from '../../../backtest/lib.js';

export default {
  id: 'divergence-pivot',
  name: 'Phân kỳ RSI + EMA50 + pivot ngày',
  videos: [17, 35],
  rules: 'Đáy giá thấp hơn nhưng RSI cao hơn, rồi giá vượt EMA50 và pivot ngày. Thoát khi thủng EMA50.',
  signals(x) {
    const e = x.ema(50), r = x.rsi(14), side = map(x.n, (i) => sign(x.c[i] - e[i])), ok = (i, s) => s * (x.c[i] - e[i]) > 0 && s * (x.c[i] - x.pivot[i]) > 0;
    return x.market((i, s) => {
      const a = (s > 0 ? x.swing.prevLowAt : x.swing.prevHighAt)[i], b = (s > 0 ? x.swing.lowAt : x.swing.highAt)[i];
      return a > 0 && i - b < 30 && s * (x.down(b, s) - x.down(a, s)) < 0 && s * (r[b] - r[a]) > 0 && ok(i, s) && !ok(i - 1, s);
    }, (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i] - s * 0.1 * x.atr[i], { flip: side });
  },
};
