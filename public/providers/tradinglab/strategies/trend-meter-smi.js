// EMA Trend Meter + SMI. Video: #86.
import { ema, highest, lowest, map } from '../../../backtest/lib.js';

export default {
  id: 'trend-meter-smi',
  name: 'EMA Trend Meter + SMI',
  videos: [86],
  rules: 'EMA13 trên EMA21/34/55, SMI cắt lên từ vùng quá bán. Target 2R.',
  signals(x) {
    const [b, ...rest] = [13, 21, 34, 55].map((k) => x.ema(k)), hi = x.high(10).map((v) => v || 0), lo = x.low(10).map((v) => v || 0);
    const top = ema(ema(map(x.n, (i) => x.c[i] - (hi[i] + lo[i]) / 2), 3), 3), range = ema(ema(map(x.n, (i) => hi[i] - lo[i]), 3), 3), smi = map(x.n, (i) => (200 * top[i]) / Math.max(range[i], 1e-9)), signal = ema(smi, 3), min = lowest(smi, 5), max = highest(smi, 5);
    return x.market((i, s) => rest.every((e) => s * (b[i] - e[i]) > 0) && x.crossed(smi, signal, i, s) && (s > 0 ? min[i] < -40 : max[i] > 40), (i, s) => (s > 0 ? x.low(10) : x.high(10))[i], { rr: 2 });
  },
};
