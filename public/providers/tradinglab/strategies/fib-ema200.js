// Golden zone trùng EMA200. Video: #10, #59.
// Giả định thêm vì video không nêu rõ: bỏ anchored VWAP.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'fib-ema200',
  name: 'Golden zone trùng EMA200',
  videos: [10, 59],
  rules: 'Nhịp mạnh, EMA200 nằm trong vùng hồi 0,382-0,618; chờ mua ở 0,5. Stop dưới 0,7, target ở đỉnh nhịp.',
  signals(x) {
    const e = x.ema(200);
    return x.scan((i, s) => {
      if (!breaksSwing(x, i, s)) return null;
      const base = (s > 0 ? x.swing.low : x.swing.high)[i], top = x.up(i, s), leg = s * (top - base);
      if (!(leg > 4 * x.atr[i])) return null;
      const depth = (s * (top - e[i])) / leg;
      return depth >= 0.382 && depth <= 0.618 ? { limit: top - s * 0.5 * leg, stop: top - s * 0.7 * leg, target: top } : null;
    });
  },
};
