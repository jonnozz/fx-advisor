// SSL Hybrid + Volume Oscillator. Video: #67.
// Giả định thêm vì video không nêu rõ: đường nền dùng EMA200; bỏ The Next Pivot vì không có công thức.
import { ema } from '../../../backtest/lib.js';

export default {
  id: 'baseline-volume',
  name: 'SSL Hybrid + Volume Oscillator',
  videos: [67],
  rules: 'Giá vượt đường nền 200, volume đang tăng. Stop ở đáy gần nhất, target ở đỉnh gần nhất.',
  signals(x) {
    const e = x.ema(200), v5 = ema(x.v, 5), v10 = ema(x.v, 10), ok = (i, s) => s * (x.c[i] - e[i]) > 0.2 * x.atr[i] && s * (e[i] - e[i - 5]) > 0 && v5[i] > v10[i];
    return x.market((i, s) => ok(i, s) && !ok(i - 1, s), (i, s) => (s > 0 ? x.low(20) : x.high(20))[i], { target: (i, s) => (s > 0 ? x.high(50) : x.low(50))[i] });
  },
};
