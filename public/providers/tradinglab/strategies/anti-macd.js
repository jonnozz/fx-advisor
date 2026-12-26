// Anti setup, MACD 3/10/16. Video: #70.
import { highest, lowest, map, sma } from '../../../backtest/lib.js';

export default {
  id: 'anti-macd',
  name: 'Anti setup, MACD 3/10/16',
  videos: [70],
  rules: 'MACD 3/10 tạo cực trị mới, hồi sát đường tín hiệu rồi quay lại theo trend. Target 1,5R.',
  signals(x) {
    const a = x.sma(3), b = x.sma(10), f = map(x.n, (i) => a[i] - b[i] || 0), g = sma(f, 16).map((v) => v || 0), d = map(x.n, (i) => f[i] - g[i]), tops = [highest(f, 10), highest(f, 40)], bottoms = [lowest(f, 10), lowest(f, 40)];
    return x.market((i, s) => { const [near, far] = s > 0 ? tops : bottoms; return s * (g[i] - g[i - 1]) > 0 && s * (near[i] - far[i]) >= 0 && Math.abs(d[i - 1]) < 0.15 * x.atr[i] && s * (d[i] - d[i - 1]) > 0 && s * (d[i - 1] - d[i - 2]) <= 0; }, (i, s) => (s > 0 ? x.low(10) : x.high(10))[i], { rr: 1.5 });
  },
};
